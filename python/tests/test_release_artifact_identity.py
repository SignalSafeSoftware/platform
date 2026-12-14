"""Reject ambiguous release identities before an artifact consumer can execute."""

import io
import os
import stat
import subprocess
import sys
import tarfile
import tomllib
import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
PROJECT = tomllib.loads((ROOT / "python/pyproject.toml").read_text())["project"]
DISTRIBUTION = PROJECT["name"].replace("-", "_")
VERSION = PROJECT["version"]


def metadata_document(scenario: str) -> bytes:
    headers = {"Name": [PROJECT["name"]], "Version": [VERSION]}
    for field in ("Name", "Version"):
        if scenario == f"missing-{field.lower()}":
            headers[field] = []
        elif scenario == f"duplicate-{field.lower()}":
            headers[field] *= 2
        elif scenario == f"wrong-{field.lower()}":
            headers[field] = ["other-project" if field == "Name" else "0.0.0"]
    return (
        "Metadata-Version: 2.4\n"
        + "".join(
            f"{field}: {value}\n" for field, values in headers.items() for value in values
        )
        + "\n"
    ).encode()


def zip_entry(package: zipfile.ZipFile, name: str, content: bytes, mode: int) -> None:
    info = zipfile.ZipInfo(name)
    info.external_attr = mode << 16
    package.writestr(info, content)


def write_wheel(directory: Path, scenario: str) -> None:
    name = f"{DISTRIBUTION}-{VERSION}.dist-info/METADATA"
    if scenario == "wrong-entry":
        name = "other-project.dist-info/METADATA"
    with zipfile.ZipFile(
        directory / f"{DISTRIBUTION}-{VERSION}-py3-none-any.whl", "w"
    ) as package:
        mode = stat.S_IFLNK if scenario == "symlink-entry" else stat.S_IFREG
        zip_entry(package, name, metadata_document(scenario), mode | 0o644)
        if scenario == "duplicate-entry":
            with pytest.warns(UserWarning, match="Duplicate name"):
                zip_entry(
                    package, name, metadata_document(scenario), stat.S_IFREG | 0o644
                )
        zip_entry(package, "platform_core/py.typed", b"", stat.S_IFREG | 0o644)
        for source in (ROOT / "python/src/platform_core").rglob("*.py"):
            zip_entry(
                package,
                source.relative_to(ROOT / "python/src").as_posix(),
                source.read_bytes(),
                stat.S_IFREG | 0o644,
            )


def tar_entry(package: tarfile.TarFile, name: str, content: bytes, kind: bytes) -> None:
    info = tarfile.TarInfo(name)
    info.type = kind
    info.size = len(content) if kind == tarfile.REGTYPE else 0
    info.linkname = "unread-target" if kind in {tarfile.SYMTYPE, tarfile.LNKTYPE} else ""
    package.addfile(info, io.BytesIO(content) if kind == tarfile.REGTYPE else None)


def write_sdist(directory: Path, scenario: str) -> None:
    name = f"{DISTRIBUTION}-{VERSION}/PKG-INFO"
    if scenario == "wrong-entry":
        name = "other-project/PKG-INFO"
    kinds = {
        "symlink-entry": tarfile.SYMTYPE,
        "hardlink-entry": tarfile.LNKTYPE,
        "directory-entry": tarfile.DIRTYPE,
    }
    with tarfile.open(directory / f"{DISTRIBUTION}-{VERSION}.tar.gz", "w:gz") as package:
        tar_entry(
            package,
            name,
            metadata_document(scenario),
            kinds.get(scenario, tarfile.REGTYPE),
        )
        if scenario == "duplicate-entry":
            tar_entry(package, name, metadata_document(scenario), tarfile.REGTYPE)
        tar_entry(
            package, f"{DISTRIBUTION}-{VERSION}/docs/README.md", b"docs", tarfile.REGTYPE
        )


@pytest.mark.parametrize(
    "archive,scenario,diagnostic",
    [
        (archive, scenario, diagnostic)
        for archive in ("wheel", "sdist")
        for scenario, diagnostic in (
            ("missing-name", "unique project name"),
            ("duplicate-name", "unique project name"),
            ("wrong-name", "unique project name"),
            ("missing-version", "unique project version"),
            ("duplicate-version", "unique project version"),
            ("wrong-version", "unique project version"),
            ("wrong-entry", "declared metadata entry"),
            ("duplicate-entry", "declared metadata entry"),
            ("symlink-entry", "regular"),
        )
    ]
    + [
        ("sdist", "hardlink-entry", "one regular declared metadata entry"),
        ("sdist", "directory-entry", "one regular declared metadata entry"),
    ],
)
def test_rejects_wrong_or_ambiguous_archive_identity(
    tmp_path: Path, archive: str, scenario: str, diagnostic: str
) -> None:
    write_wheel(tmp_path, scenario if archive == "wheel" else "valid")
    write_sdist(tmp_path, scenario if archive == "sdist" else "valid")
    result = subprocess.run(
        [sys.executable, str(ROOT / "scripts/check_python_artifact.py")],
        env={**os.environ, "PLATFORM_ARTIFACT_DIRECTORY": str(tmp_path)},
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode != 0
    assert diagnostic in result.stderr
    assert "uv venv" not in result.stdout + result.stderr
