"""Portable identity defaults require no Company or learning fixture/import."""

from importlib.util import find_spec

from sqlalchemy import create_mock_engine
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.schema import CreateTable

from platform_core.models.base import PlatformBase
from platform_core.models.contracts import (
    DepartmentModel,
    SignupInvitationModel,
    UserModel,
)
from platform_core.models.defaults import Department, Person
from platform_core.models.person import PersonModel


class HostBase(DeclarativeBase):
    """Independent consumer registry composed from the public field contracts."""


class HostUser(HostBase, UserModel):
    __tablename__ = "management_user"


class HostDepartment(HostBase, DepartmentModel):
    __tablename__ = "management_department"


class HostInvitation(HostBase, SignupInvitationModel):
    __tablename__ = "management_signupinvite"


class HostPerson(HostBase, PersonModel):
    __tablename__ = "management_person"


def test_defaults_and_contracts_are_company_free() -> None:
    assert find_spec("learning_core") is None
    PlatformBase.registry.configure()
    HostBase.registry.configure()
    assert HostBase.registry is not PlatformBase.registry
    assert HostBase.metadata is not PlatformBase.metadata
    expected = {
        "management_person",
        "management_user",
        "management_department",
        "management_signupinvite",
    }
    assert set(PlatformBase.metadata.tables) == set(HostBase.metadata.tables) == expected
    engine = create_mock_engine("postgresql://", lambda *_args, **_kwargs: None)
    for metadata in (PlatformBase.metadata, HostBase.metadata):
        for table in metadata.tables.values():
            assert not {"company_id", "tenant_id", "organization_id"}.intersection(
                table.c.keys()
            )
            ddl = str(CreateTable(table).compile(dialect=engine.dialect))
            assert "management_company" not in ddl
            for foreign_key in table.foreign_keys:
                assert foreign_key.column.table.metadata is metadata
    assert Person.department_id.property.columns[0].references(
        Department.id.property.columns[0]
    )
    assert Department.deleted_by_id.property.columns[0].references(
        Person.id.property.columns[0]
    )
    for module in (
        "repositories.profiles",
        "repositories.users",
        "repositories.signup",
        "services.signup",
        "services.profiles",
        "services.users",
        "services.invitations",
    ):
        assert find_spec("platform_core." + module) is None
