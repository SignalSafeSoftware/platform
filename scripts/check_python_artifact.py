"""Check isolated installed Python artifacts without host imports."""

import os
import stat
import subprocess
import sys
import tarfile
import tempfile
import tomllib
import zipfile
from email.parser import BytesParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECT = tomllib.loads((ROOT / "python/pyproject.toml").read_text())["project"]
VERSION = PROJECT["version"]
DISTRIBUTION = PROJECT["name"].replace("-", "_")
ARTIFACTS = Path(os.environ.get("PLATFORM_ARTIFACT_DIRECTORY", str(ROOT / "python/dist")))
wheel = ARTIFACTS / f"{DISTRIBUTION}-{VERSION}-py3-none-any.whl"
sdist = ARTIFACTS / f"{DISTRIBUTION}-{VERSION}.tar.gz"
assert set(ARTIFACTS.iterdir()) == {wheel, sdist}, (
    "Release directory must contain only the declared wheel and source distribution"
)
assert all(
    artifact.is_file() and not artifact.is_symlink() for artifact in (wheel, sdist)
), "Release distributions must be regular files"
identities = []
with zipfile.ZipFile(wheel) as package:
    wheel_metadata = [
        item
        for item in package.infolist()
        if item.filename.endswith(".dist-info/METADATA")
    ]
    assert len(wheel_metadata) == 1 and wheel_metadata[0].filename == (
        f"{DISTRIBUTION}-{VERSION}.dist-info/METADATA"
    ), "Wheel must contain one declared metadata entry"
    assert stat.S_ISREG(wheel_metadata[0].external_attr >> 16), (
        "Wheel metadata must be a regular file"
    )
    identities.append(package.read(wheel_metadata[0]))
    assert "platform_core/py.typed" in package.namelist()
    module = "platform_core"
    shipped = {
        name
        for name in package.namelist()
        if name.startswith(module + "/") and name.endswith(".py")
    }
    expected = {
        str(path.relative_to(ROOT / "python/src"))
        for path in (ROOT / "python/src" / module).rglob("*.py")
    }
    assert shipped == expected, "Wheel contains stale or missing Python modules"

    assert not any(name.endswith((".js", ".ts", ".tsx")) for name in package.namelist())
with tarfile.open(sdist) as package:
    sdist_metadata = [
        item
        for item in package.getmembers()
        if item.name == f"{DISTRIBUTION}-{VERSION}/PKG-INFO"
    ]
    assert len(sdist_metadata) == 1 and sdist_metadata[0].isfile(), (
        "Source distribution must contain one regular declared metadata entry"
    )
    metadata_stream = package.extractfile(sdist_metadata[0])
    assert metadata_stream is not None
    with metadata_stream:
        identities.append(metadata_stream.read())
    assert any("/docs/" in name for name in package.getnames())
for document in identities:
    metadata = BytesParser().parsebytes(document)
    assert metadata.get_all("Name") == [PROJECT["name"]], (
        "Distribution metadata must declare the unique project name"
    )
    assert metadata.get_all("Version") == [VERSION], (
        "Distribution metadata must declare the unique project version"
    )
with tempfile.TemporaryDirectory(prefix="platform-core-wheel-") as directory:
    env = Path(directory) / "venv"
    subprocess.run(["uv", "venv", "--python", sys.executable, str(env)], check=True)
    python = env / "bin/python"
    subprocess.run(
        [
            "uv",
            "pip",
            "install",
            "--python",
            str(python),
            "--find-links",
            str(ROOT / "python/vendor"),
            str(wheel),
        ],
        check=True,
    )
    subprocess.run(
        [
            str(python),
            "-I",
            "-c",
            """from platform_core.services.departments import DepartmentService
from platform_core.repositories.people import PersonRepository
from platform_core.repositories.departments import DepartmentRepository
from platform_core.invitations import InvitationFields
from sqlalchemy.orm import Session
from platform_core.models.defaults import Department, Person, SignupInvitation, User
from platform_core.models.base import PlatformBase
from importlib.util import find_spec
PlatformBase.registry.configure()
session = Session()
service = DepartmentService(
    DepartmentRepository(Department, session), PersonRepository(Person, session)
)
assert service.repository.session is session
assert set(PlatformBase.metadata.tables) == {
    'management_department', 'management_person',
    'management_signupinvite', 'management_user',
}
assert Person.__table__.c.username.nullable
assert Person.__table__.c.password.nullable
assert find_spec('learning_core') is None
for module in (
    'repositories.companies', 'repositories.profiles', 'repositories.signup',
    'repositories.users', 'services.companies', 'services.signup',
    'services.profiles', 'services.users', 'services.invitations',
):
    assert find_spec('platform_core.' + module) is None
assert InvitationFields('email', 'First', 'Last', 'active', []).area == []
for table in PlatformBase.metadata.tables.values():
    assert table.name != 'management_company'
    assert not {'company_id', 'tenant_id', 'organization_id'}.intersection(table.c.keys())
    for fk in table.foreign_keys:
        assert fk.column.table.metadata is PlatformBase.metadata
""",
        ],
        cwd=directory,
        check=True,
    )
print("Installed Python service/repository imports and distribution boundaries passed")
