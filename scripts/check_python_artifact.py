"""Check isolated installed Python artifacts without host imports."""

import os
import subprocess
import sys
import tarfile
import tempfile
import tomllib
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECT = tomllib.loads((ROOT / "python/pyproject.toml").read_text())["project"]
VERSION = PROJECT["version"]
DISTRIBUTION = PROJECT["name"].replace("-", "_")
ARTIFACTS = Path(
    os.environ.get("PLATFORM_ARTIFACT_DIRECTORY", str(ROOT / "python/dist"))
)
wheel = ARTIFACTS / f"{DISTRIBUTION}-{VERSION}-py3-none-any.whl"
with zipfile.ZipFile(wheel) as package:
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
with tarfile.open(ARTIFACTS / f"{DISTRIBUTION}-{VERSION}.tar.gz") as package:
    assert any("/docs/" in name for name in package.getnames())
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
