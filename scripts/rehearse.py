"""Verify tested distributions without extracting, executing or publishing them."""

import base64
import hashlib
import json
import re
import tarfile
import tomllib
import zipfile
from email.parser import BytesParser
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def tar_member(path, name):
    with tarfile.open(path, "r:gz") as archive:
        (member,) = [item for item in archive if item.name == name]
        require(member.isfile(), "Expected regular metadata file")
        return archive.extractfile(member).read()


def check_folder(folder, filenames, revision):
    entries = list(folder.iterdir())
    require({p.name for p in entries} == filenames | {"revision.txt"}, "Unexpected artifact set")
    require(all(p.is_file() and not p.is_symlink() for p in entries), "Unsafe file")
    require((folder / "revision.txt").read_text().strip() == revision, "Stale producer")


def npm_files(folder, manifests, revision):
    names = {f"{pkg['name'][1:].replace('/', '-')}-{pkg['version']}.tgz": pkg for pkg in manifests}
    check_folder(folder, set(names) | {f + ".sri" for f in names}, revision)
    files = {}
    for filename, pkg in names.items():
        path = folder / filename
        data = path.read_bytes()
        integrity = "sha512-" + base64.b64encode(hashlib.sha512(data).digest()).decode()
        require(integrity == (folder / (filename + ".sri")).read_text(), "npm integrity mismatch")
        packed = json.loads(tar_member(path, "package/package.json"))
        require(packed == pkg, "Packed manifest differs from workspace")
        files[pkg["name"]] = {filename: {"sha256": digest(data), "integrity": integrity}}
    return files


def python_files(folder, pkg, revision):
    stem = pkg["name"].replace("-", "_") + "-" + pkg["version"]
    wheel, source = stem + "-py3-none-any.whl", stem + ".tar.gz"
    check_folder(folder, {wheel, source, "SHA256SUMS"}, revision)
    files = {f: {"sha256": digest((folder / f).read_bytes())} for f in (wheel, source)}
    sums = "".join(f"{info['sha256']}  {name}\n" for name, info in files.items())
    require((folder / "SHA256SUMS").read_text() == sums, "Python integrity mismatch")
    with zipfile.ZipFile(folder / wheel) as archive:
        (metadata,) = [item for item in archive.infolist() if item.filename.endswith(".dist-info/METADATA")]
        wheel_info = archive.read(metadata)
    for raw in (wheel_info, tar_member(folder / source, stem + "/PKG-INFO")):
        info = BytesParser().parsebytes(raw)
        require(info.get_all("Name") == [pkg["name"]], "Incorrect Python package")
        require(info.get_all("Version") == [pkg["version"]], "Incorrect Python version")
    return {pkg["name"]: files}


NPM_SCOPE = "@signalsafe/"
NPM_PRERELEASE = re.compile(r"(alpha|beta|next|rc)\.(0|[1-9]\d*)", re.ASCII)
STABLE = re.compile(r"\d+\.\d+\.\d+", re.ASCII)


def version_key(version):
    require(STABLE.fullmatch(version), "Expected stable version")
    return tuple(map(int, version.split(".")))


def candidate(pkg, files, previous, registry, tags):
    name, version = pkg["name"], pkg["version"]
    baseline = previous["version"]
    base, separator, suffix = version.partition("-")
    is_npm = name.startswith(NPM_SCOPE)
    if separator:
        require(is_npm and NPM_PRERELEASE.fullmatch(suffix), "Invalid npm prerelease")
    require((version_key(base), not separator) >= (version_key(baseline), True), "Version regression")
    if is_npm:
        latest, versions = registry["dist-tags"]["latest"], registry["versions"]
        require(registry["name"] == name, "Unexpected npm registry identity")
        require(versions[baseline]["dist"]["integrity"] == previous["integrity"], "npm baseline mismatch")
    else:
        latest, versions = registry["info"]["version"], registry["releases"]
        require(registry["info"]["name"] == name, "Unexpected PyPI registry identity")
        hashes = {item["filename"]: item["digests"]["sha256"] for item in versions[baseline]}
        require(hashes == previous["files"], "PyPI baseline mismatch")
    highest = max(filter(STABLE.fullmatch, versions), key=version_key)
    require(latest == baseline == highest, "Refresh the reviewed release baseline")
    tag = name.removeprefix(NPM_SCOPE) + "/v" + version
    require(tag not in tags, "Existing release tag")
    return {
        "name": name,
        "version": version,
        "tag": tag,
        "previous": previous,
        "files": files[name],
        "status": "occupied" if version in versions else "unpublished",
    }


def rehearse(directory, revision, run_id, attempt, registry, tags):
    require(re.fullmatch("[a-f0-9]{40}", revision), "Invalid revision")
    require(all(re.fullmatch(r"[1-9]\d*", n, re.ASCII) for n in (run_id, attempt)), "Invalid run identity")
    root = Path("packages")
    core, react = [
        json.loads((root / owner / "typescript/package.json").read_bytes()) for owner in ("core", "react")
    ]
    python = tomllib.loads((root / "core/python/pyproject.toml").read_text())["project"]
    baseline = json.loads(Path("docs/release-baseline.json").read_bytes())
    require({p["name"] for p in (core, react, python)} == set(baseline), "Unexpected package family")
    groups = {"core": [core], "react": [react]}
    suffix = f"-{run_id}-{attempt}"
    folders = {p.name: p for p in directory.iterdir()}
    expected = {owner: f"rehearsal-{owner}{suffix}" for owner in [*groups, "python"]}
    require(set(folders) == set(expected.values()), "Missing or stale artifacts")
    require(all(p.is_dir() and not p.is_symlink() for p in folders.values()), "Unsafe artifact folder")
    files = python_files(folders[expected["python"]], python, revision)
    for owner, manifests in groups.items():
        files.update(npm_files(folders[expected[owner]], manifests, revision))
    packages = [
        candidate(pkg, files, baseline[pkg["name"]], registry[pkg["name"]], tags)
        for pkg in (core, react, python)
    ]
    return {
        "publish": False,
        "revision": revision,
        "runId": run_id,
        "runAttempt": attempt,
        "packages": packages,
    }
