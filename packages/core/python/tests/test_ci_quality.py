"""Keep imported native coverage lossless and full-lock audits complete."""

import runpy
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch

import ci_quality
import pytest

REVISION = "a" * 40


@pytest.fixture
def project(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    (tmp_path / "python/src").mkdir(parents=True)
    (tmp_path / "scripts").mkdir()
    (tmp_path / "typescript/src").mkdir(parents=True)
    (tmp_path / "python/src/module.py").write_text("value = 1\n")
    (tmp_path / "scripts/owned.py").write_text("value = 2\n")
    (tmp_path / "typescript/src/module.ts").write_text("export const value = 1;\n")
    (tmp_path / "python/pyproject.toml").write_text('[project]\nversion = "1.2.3"\n')
    (tmp_path / "typescript/package.json").write_text('{"version":"4.5.6"}')
    monkeypatch.setattr(subprocess, "check_output", lambda *_args, **_kwargs: REVISION)
    return tmp_path


def write_python_report(root: Path, content: str | None = None) -> Path:
    report = root / "python/coverage.xml"
    report.write_text(
        content
        or '<coverage lines-valid="1"><sources><source>old</source></sources>'
        '<packages><package><classes><class name="module" filename="src/module.py">'
        '<lines><line number="1" hits="3" branch="true" '
        'condition-coverage="100% (2/2)"/></lines></class>'
        '<class name="owned" filename="owned.py"><lines><line number="1" '
        'hits="4"/></lines></class></classes></package></packages></coverage>'
    )
    return report


def write_typescript_reports(root: Path, content: str = "") -> None:
    for name in ci_quality.TYPESCRIPT_REPORTS:
        report = root / name
        report.parent.mkdir(exist_ok=True, parents=True)
        report.write_text(
            content
            or "TN:owned\nSF:src/module.ts\nFN:1,value\nFNDA:3,value\n"
            "DA:1,3\nBRDA:1,0,0,2\nBRDA:1,0,1,1\nend_of_record\n"
        )


def test_normalizes_both_language_reports_without_changing_counters(
    project: Path,
) -> None:
    report = write_python_report(project)
    before = ci_quality.report_records(ET.parse(report).getroot())
    ci_quality.normalize_python(project, REVISION)
    tree = ET.parse(report)
    assert ci_quality.report_records(tree.getroot()) == before
    assert [item.attrib["filename"] for item in tree.findall(".//class")] == [
        "python/src/module.py",
        "scripts/owned.py",
    ]
    assert tree.findtext("sources/source") == "."
    write_typescript_reports(project)
    originals = [(project / name).read_text() for name in ci_quality.TYPESCRIPT_REPORTS]
    ci_quality.normalize_typescript(project, REVISION)
    for name, original in zip(ci_quality.TYPESCRIPT_REPORTS, originals, strict=True):
        actual = (project / name).read_text()
        assert actual == original.replace(
            "SF:src/module.ts", "SF:typescript/src/module.ts"
        )
    for language in ("python", "typescript"):
        assert (
            project / f"coverage/{language}-revision.txt"
        ).read_text() == REVISION + "\n"


@pytest.mark.parametrize("revision", ["", "b" * 40])
def test_rejects_stale_or_missing_revisions_before_reading_reports(
    project: Path, revision: str
) -> None:
    with pytest.raises(ValueError, match="revision differs"):
        ci_quality.normalize_python(project, revision)


@pytest.mark.parametrize("filename", ["../../../outside.py", "/outside.py"])
def test_rejects_escaping_source_names(project: Path, filename: str) -> None:
    write_python_report(
        project,
        '<coverage><sources/><class filename="' + filename + '"/></coverage>',
    )
    with pytest.raises(ValueError, match="inside the checkout"):
        ci_quality.normalize_python(project, REVISION)


def test_rejects_source_symlinks_even_when_target_is_internal(project: Path) -> None:
    (project / "typescript/link.ts").symlink_to(project / "typescript/src/module.ts")
    write_typescript_reports(project, "SF:link.ts\nDA:1,1\n")
    with pytest.raises(ValueError, match="symlink"):
        ci_quality.normalize_typescript(project, REVISION)


def test_lcov_preserves_whitespace_and_unicode_in_source_names(project: Path) -> None:
    (project / "typescript/src/é name.ts ").write_text("export const value = 1;")
    write_typescript_reports(project, "SF:src/é name.ts \nDA:1,2\n")
    ci_quality.normalize_typescript(project, REVISION)
    for name in ci_quality.TYPESCRIPT_REPORTS:
        assert (project / name).read_text() == "SF:typescript/src/é name.ts \nDA:1,2\n"


@pytest.mark.parametrize("content", ["TN:empty\n", "SF:absent.ts\nDA:1,1\n"])
def test_rejects_empty_or_missing_lcov_sources(project: Path, content: str) -> None:
    write_typescript_reports(project, content)
    with pytest.raises(ValueError):
        ci_quality.normalize_typescript(project, REVISION)
    assert not (project / "coverage/typescript-revision.txt").exists()


@pytest.mark.parametrize(
    "content",
    [
        "<coverage/>",
        "<coverage><sources/></coverage>",
        '<coverage><sources/><class filename="absent.py"/></coverage>',
    ],
)
def test_rejects_incomplete_cobertura_reports(project: Path, content: str) -> None:
    write_python_report(project, content)
    with pytest.raises(ValueError):
        ci_quality.normalize_python(project, REVISION)
    assert not (project / "coverage/python-revision.txt").exists()


def test_rejects_ambiguous_or_structurally_changed_reports(project: Path) -> None:
    (project / "python/owned.py").write_text("value = 1")
    write_python_report(project)
    with pytest.raises(ValueError, match="absent or ambiguous"):
        ci_quality.normalize_python(project, REVISION)
    (project / "python/owned.py").unlink()
    write_python_report(
        project,
        '<coverage><sources><class filename="owned.py"/></sources></coverage>',
    )
    with pytest.raises(ValueError, match="changed report counters"):
        ci_quality.normalize_python(project, REVISION)


def write_lock(project: Path, extra: str = "") -> None:
    (project / "python/uv.lock").write_text(
        '[[package]]\nname="local"\nversion="1"\nsource={editable="."}\n'
        '[[package]]\nname="runtime"\nversion="2"\nsource={registry="registry"}\n'
        'sdist={hash="sha256:a"}\nwheels=[{hash="sha256:b"},{hash="sha256:a"}]\n'
        '[[package]]\nname="dev-only"\nversion="3"\nsource={registry="registry"}\n'
        'wheels=[{hash="sha256:c"}]\n' + extra
    )


def test_audits_every_registry_version_and_all_unique_artifact_hashes(
    project: Path,
) -> None:
    write_lock(project)
    ci_quality.export_audit(project)
    assert (project / "audit-requirements.txt").read_text() == (
        "runtime==2 --hash=sha256:a --hash=sha256:b\ndev-only==3 --hash=sha256:c\n"
    )


@pytest.mark.parametrize(
    "content",
    [
        '[[package]]\nname="local"\nsource={editable="."}\n',
        '[[package]]\nname="bad"\nsource={registry="registry"}\n',
    ],
)
def test_refuses_empty_audits_and_registry_packages_without_hashes(
    project: Path, content: str
) -> None:
    (project / "python/uv.lock").write_text(content)
    with pytest.raises(ValueError):
        ci_quality.export_audit(project)


@pytest.mark.parametrize(
    "language,tag", [("python", "py-v1.2.3"), ("typescript", "ts-v4.5.6")]
)
def test_release_guard_requires_exact_version_and_default_revision(
    project: Path, monkeypatch: pytest.MonkeyPatch, language: str, tag: str
) -> None:
    ci_quality.verify_release(project, language, tag)
    with pytest.raises(ValueError, match="tag/version"):
        ci_quality.verify_release(project, language, tag + "-other")
    revisions = iter(["b" * 40, REVISION])
    monkeypatch.setattr(
        subprocess, "check_output", lambda *_args, **_kwargs: next(revisions)
    )
    with pytest.raises(ValueError, match="revision differs"):
        ci_quality.verify_release(project, language, tag)


def test_cli_dispatches_each_owning_operation(
    project: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(ci_quality, "ROOT", project)
    monkeypatch.setenv("GITHUB_SHA", REVISION)
    write_lock(project)
    write_python_report(project)
    write_typescript_reports(project)
    for operation in (
        "audit",
        "python-coverage",
        "typescript-coverage",
        "python-release",
        "typescript-release",
    ):
        monkeypatch.setattr(sys, "argv", ["ci_quality.py", operation])
        monkeypatch.setenv(
            "GITHUB_REF_NAME",
            "py-v1.2.3" if operation == "python-release" else "ts-v4.5.6",
        )
        ci_quality.main()


def test_executable_entrypoint_runs_the_full_lock_export() -> None:
    source = Path(ci_quality.__file__)
    lock = (
        '[[package]]\nname="runtime"\nversion="2"\n'
        'source={registry="r"}\nsdist={hash="sha256:a"}'
    )
    with (
        patch.object(sys, "argv", ["ci_quality.py", "audit"]),
        patch.object(Path, "read_text", return_value=lock),
        patch.object(Path, "write_text") as write,
    ):
        runpy.run_path(str(source), run_name="__main__")
    assert write.call_args.args == ("runtime==2 --hash=sha256:a\n",)
