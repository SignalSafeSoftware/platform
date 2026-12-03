"""Portable Person mutations preserve scope, locking and the caller transaction."""

from datetime import UTC, datetime

import pytest
from sqlalchemy.orm import Session
from sqlphilosophy.sync.query import StatementQueryBuilder

from platform_core.invitations import InvitationFields
from platform_core.models.defaults import Department, Person
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.people import PersonRepository
from platform_core.services.departments import DepartmentService

NOW = datetime(2026, 11, 29, tzinfo=UTC)
FIELDS = InvitationFields("person@example.test", "First", "Last", "active", ["employee"])


def test_person_queries_and_invitation_mutations(session: Session) -> None:
    people = PersonRepository(Person, session)
    assert people.current(999) is None
    assert people.login("missing") is None
    assert people.recovery_candidates("missing") == []
    assert not people.username_exists("missing")
    assert not people.email_exists("person@example.test")
    assert not people.invitation_email_exists("person@example.test")
    person = people.create_invitation(fields=FIELDS, token="token", expiration=NOW)
    assert person.login_enabled is False
    assert person.area == ["employee"]
    assert people.current(person.id, lock=True) is person
    assert people.current(person.id) is person
    assert people.invitation_email_exists("person@example.test")
    assert not people.invitation_email_exists(
        "person@example.test", exclude_profile_id=person.id
    )
    assert not people.email_exists("person@example.test")
    replacement = InvitationFields(
        "changed@example.test", "Changed", "Name", "inactive", []
    )
    assert people.update_invitation(profile_id=999, fields=replacement) is None
    assert people.update_invitation(profile_id=person.id, fields=replacement) is person
    assert (
        person.email,
        person.first_name,
        person.last_name,
        person.status,
        person.area,
    ) == ("changed@example.test", "Changed", "Name", "inactive", [])
    person.username, person.password, person.date_joined = "username", "hash", NOW
    person.login_enabled = True
    session.flush()
    assert people.login("username") is person
    assert people.username_exists("username")
    assert people.email_exists("changed@example.test")
    assert not people.email_exists("changed@example.test", excluding=person.id)
    assert people.recovery_candidates("CHANGED@example.test") == [person]
    assert people.update_invitation(profile_id=person.id, fields=FIELDS) is None


def test_person_queries_apply_host_repository_scope(session: Session) -> None:
    people = PersonRepository(Person, session)
    hidden = people.create_invitation(fields=FIELDS, token="hidden", expiration=NOW)
    hidden.username, hidden.password, hidden.date_joined = "hidden", "hash", NOW
    hidden.login_enabled = True
    session.flush()

    class Restricted(PersonRepository[Person]):
        def apply_scope(
            self, statement: StatementQueryBuilder[Person]
        ) -> StatementQueryBuilder[Person]:
            return statement.where(Person.id != hidden.id)

    scoped = Restricted(Person, session)
    assert scoped.current(hidden.id) is None
    assert scoped.login("hidden") is None
    assert scoped.recovery_candidates(hidden.email) == []
    assert not scoped.username_exists("hidden")
    assert not scoped.email_exists(hidden.email)
    assert scoped.update_invitation(profile_id=hidden.id, fields=FIELDS) is None


def test_person_department_service_and_repository_operations(session: Session) -> None:
    departments = DepartmentRepository(Department, session)
    people = PersonRepository(Person, session)
    service = DepartmentService(departments, people)
    assert service.get_department(department_id=999) is None
    assert service.update_department(department_id=999, patch={}) is None
    assert not service.delete_department(department_id=999)
    assert service.assign_department(department_id=999, profile_ids=[]) == 0
    assert service.assign_department(department_id=999, profile_ids=[1]) == 0
    department = service.create_department(name="Finance", external_id="finance")
    assert departments.get_id_by_name(name="missing") is None
    assert departments.get_id_by_name(name="Finance") == department.id
    assert departments.count_active() == 1
    assert departments.names_by_ids(department_ids=[]) == {}
    assert departments.names_by_ids(department_ids=[department.id]) == {
        department.id: "Finance"
    }
    assert service.update_department(department_id=department.id, patch={}) is department
    assert (
        service.update_department(
            department_id=department.id, patch={"name": "Operations", "ignored": "x"}
        )
        is department
    )
    assert department.name == "Operations"
    person = people.create_invitation(fields=FIELDS, token="token", expiration=NOW)
    assert (
        service.assign_department(department_id=department.id, profile_ids=[person.id])
        == 1
    )
    session.refresh(person)
    assert person.department_id == department.id
    assert service.delete_department(department_id=department.id)
    assert service.delete_department(department_id=department.id)
    assert service.get_department(department_id=department.id) is None


def test_department_service_rejects_mixed_sessions() -> None:
    with (
        Session() as first,
        Session() as second,
        pytest.raises(ValueError, match="same session"),
    ):
        DepartmentService(
            DepartmentRepository(Department, first), PersonRepository(Person, second)
        )


def test_missing_department_insert_is_not_silently_accepted(session: Session) -> None:
    class Missing(DepartmentRepository[Department]):
        def get_active(self, _department_id: int) -> Department | None:
            return None

    service = DepartmentService(
        Missing(Department, session), PersonRepository(Person, session)
    )
    with pytest.raises(RuntimeError, match="missing after insert"):
        service.create_department(name="Missing")


def test_persisted_enum_display_contract() -> None:
    from platform_core.enums import ProfileArea

    assert str(ProfileArea.OWNER) == "ProfileArea.OWNER"
    assert f"{ProfileArea.OWNER}" == "ProfileArea.OWNER"


def test_current_rejects_an_incompatible_host_projection(session: Session) -> None:
    people = PersonRepository(Person, session)
    person = people.create_invitation(fields=FIELDS, token="token", expiration=NOW)

    class InvalidProjection(PersonRepository[Person]):
        def apply_scope(
            self, statement: StatementQueryBuilder[Person]
        ) -> StatementQueryBuilder[Person]:
            return statement.select_columns(Person.id)

    invalid = InvalidProjection(Person, session)
    with pytest.raises(TypeError, match="different model"):
        invalid.current(person.id)


def test_department_reads_and_assignment_preserve_host_scopes(session: Session) -> None:
    departments = DepartmentRepository(Department, session)
    people = PersonRepository(Person, session)
    department = departments.create_department(name="Restricted")
    person = people.create_invitation(fields=FIELDS, token="scope", expiration=NOW)

    class RestrictedDepartment(DepartmentRepository[Department]):
        def apply_scope(
            self, statement: StatementQueryBuilder[Department]
        ) -> StatementQueryBuilder[Department]:
            return statement.where(Department.id != department.id)

    class RestrictedPerson(PersonRepository[Person]):
        def apply_scope(
            self, statement: StatementQueryBuilder[Person]
        ) -> StatementQueryBuilder[Person]:
            return statement.where(Person.id != person.id)

    scoped = RestrictedDepartment(Department, session)
    assert scoped.get_active(department.id) is None
    assert scoped.get_retained(department.id) is None
    assert scoped.names_by_ids(department_ids=[department.id]) == {}
    with pytest.raises(LookupError, match="repository scope"):
        scoped.soft_delete(department.id)
    assert (
        RestrictedPerson(Person, session).assign_department(
            department_id=department.id, profile_ids=[person.id]
        )
        == 0
    )
    session.refresh(person)
    assert person.department_id is None
    assert department.deleted_on is None
