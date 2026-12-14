"""Tested CI evidence normalization, complete audits and release guards."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import tomllib
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TYPESCRIPT_REPORTS = (
    "typescript/coverage/lcov.info",
    "typescript/coverage/config.lcov",
)


def checked_revision(root: Path, revision: str) -> None:
    """Require evidence to describe the actual checked-out source revision."""
    actual = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=root, text=True
    ).strip()
    if not revision or actual != revision:
        raise ValueError("Coverage revision differs from the checkout")


def source_file(root: Path, base: Path, value: str) -> Path:
    """Reject escaping report names before probing their source files."""
    candidate = Path(os.path.abspath(base / value))
    if not candidate.is_relative_to(root):
        raise ValueError("Coverage source must remain inside the checkout")
    relative = candidate.relative_to(root)
    current = root
    for part in relative.parts:
        current = current / part
        if current.is_symlink():
            raise ValueError("Coverage source cannot follow a symlink")
    return candidate


def normalize_typescript(root: Path, revision: str) -> None:
    """Normalize only LCOV source identities, preserving every native counter."""
    checked_revision(root, revision)
    for name in TYPESCRIPT_REPORTS:
        report = root / name
        original = report.read_text(encoding="utf-8").splitlines(keepends=True)
        normalized = []
        sources = 0
        for line in original:
            if line.startswith("SF:"):
                path = source_file(root, root / "typescript", line[3:].rstrip("\r\n"))
                if not path.is_file():
                    raise ValueError("LCOV source is absent from the checkout")
                normalized.append(f"SF:{path.relative_to(root).as_posix()}\n")
                sources += 1
            else:
                normalized.append(line)
        if not sources:
            raise ValueError("LCOV report contains no source records")
        report.write_text("".join(normalized), encoding="utf-8")
    seal_revision(root, "typescript", revision)


def normalize_python(root: Path, revision: str) -> None:
    """Resolve multi-source Cobertura filenames without changing native hits."""
    checked_revision(root, revision)
    report = root / "python/coverage.xml"
    tree = ET.parse(report)
    document = tree.getroot()
    sources = document.find("sources")
    if sources is None:
        raise ValueError("Cobertura report has no source roots")
    classes = document.findall(".//class")
    if not classes:
        raise ValueError("Cobertura report has no source records")
    before = report_records(document)
    for item in classes:
        filename = item.attrib["filename"]
        candidates = {
            path
            for base in (root / "python", root / "scripts")
            if (path := source_file(root, base, filename)).is_file()
        }
        if len(candidates) != 1:
            raise ValueError("Cobertura source is absent or ambiguous")
        item.set("filename", candidates.pop().relative_to(root).as_posix())
    sources.clear()
    ET.SubElement(sources, "source").text = "."
    if before != report_records(document):
        raise ValueError("Coverage normalization changed report counters")
    tree.write(report, encoding="utf-8", xml_declaration=True)
    seal_revision(root, "python", revision)


def report_records(document: ET.Element) -> list[tuple[str, dict[str, str], str | None]]:
    """Retain all report data except the explicitly normalized source names."""
    records = []
    for item in document.iter():
        if item.tag in {"sources", "source"}:
            continue
        attributes = dict(item.attrib)
        if item.tag == "class":
            attributes.pop("filename")
        records.append((item.tag, attributes, item.text))
    return records


def seal_revision(root: Path, language: str, revision: str) -> None:
    """Write a source seal after the complete language report was checked."""
    output = root / "coverage"
    output.mkdir(exist_ok=True)
    (output / f"{language}-revision.txt").write_text(revision + "\n", encoding="utf-8")


def export_audit(root: Path) -> None:
    """Export every registry version and artifact hash in the full Python lock."""
    lock = tomllib.loads((root / "python/uv.lock").read_text(encoding="utf-8"))
    requirements = []
    for package in lock["package"]:
        if "registry" not in package["source"]:
            continue
        artifacts = [package.get("sdist"), *package.get("wheels", [])]
        hashes = sorted({artifact["hash"] for artifact in artifacts if artifact})
        if not hashes:
            raise ValueError("A locked registry package has no artifact hashes")
        requirements.append(
            f"{package['name']}=={package['version']} "
            + " ".join(f"--hash={value}" for value in hashes)
        )
    if not requirements:
        raise ValueError("The lock has no registry versions to audit")
    (root / "audit-requirements.txt").write_text(
        "\n".join(requirements) + "\n", encoding="utf-8"
    )


def verify_release(root: Path, language: str, tag: str) -> None:
    """Require the declared release version and current fetched default source."""
    if language == "python":
        project = tomllib.loads((root / "python/pyproject.toml").read_text())["project"]
        expected = f"py-v{project['version']}"
    else:
        project = json.loads((root / "typescript/package.json").read_text())
        expected = f"ts-v{project['version']}"
    if tag != expected:
        raise ValueError("Release tag/version mismatch")
    default = subprocess.check_output(
        ["git", "rev-parse", "refs/remotes/origin/main"], cwd=root, text=True
    ).strip()
    checked_revision(root, default)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "operation",
        choices=[
            "audit",
            "python-coverage",
            "typescript-coverage",
            "python-release",
            "typescript-release",
        ],
    )
    operation = parser.parse_args().operation
    if operation == "audit":
        export_audit(ROOT)
    elif operation == "python-coverage":
        normalize_python(ROOT, os.environ["GITHUB_SHA"])
    elif operation == "typescript-coverage":
        normalize_typescript(ROOT, os.environ["GITHUB_SHA"])
    else:
        verify_release(
            ROOT, operation.removesuffix("-release"), os.environ["GITHUB_REF_NAME"]
        )


if __name__ == "__main__":
    main()
