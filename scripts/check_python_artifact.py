"""Check isolated installed Python artifacts without host imports."""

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
wheel = ROOT / "python/dist" / f"{DISTRIBUTION}-{VERSION}-py3-none-any.whl"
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
with tarfile.open(ROOT / "python/dist" / f"{DISTRIBUTION}-{VERSION}.tar.gz") as package:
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
from platform_core.services.signup import SignupService
from platform_core.repositories.signup import SignupInvitationRepository
from platform_core.repositories.users import UserRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.departments import DepartmentRepository
from platform_core.services.users import UserService
from platform_core.services.invitations import InvitationService
from platform_core.services.profiles import ProfileService
from sqlalchemy.orm import Session
from platform_core.models.defaults import Department, Profile, SignupInvitation, User
from platform_core.models.defaults import Person
from platform_core.models.base import PlatformBase
from importlib.util import find_spec
PlatformBase.registry.configure()
session = Session()
service = DepartmentService(
    DepartmentRepository(Department, session), ProfileRepository(Profile, session)
)
assert service.repository.session is session
signup = SignupService(
    SignupInvitationRepository(SignupInvitation, session),
    UserRepository(User, session), ProfileRepository(Profile, session),
    password_hash=lambda value: value,
)
assert set(PlatformBase.metadata.tables) == {
    'management_department', 'management_person', 'management_profile',
    'management_signupinvite', 'management_user',
}
assert Person.__table__.c.username.nullable
assert Person.__table__.c.password.nullable
assert find_spec('learning_core') is None
assert find_spec('platform_core.repositories.companies') is None
assert find_spec('platform_core.services.companies') is None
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
