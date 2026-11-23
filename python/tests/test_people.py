"""Unified identities retain learner records without requiring a second profile."""

from datetime import UTC, datetime

import pytest
from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from platform_core.enums import RecipientStatus
from platform_core.models.defaults import Person
from platform_core.repositories.people import PersonRepository


def person_fields(email: str) -> dict[str, object]:
    return {
        "email": email,
        "first_name": "Learner",
        "last_name": "Example",
        "title": "",
        "status": RecipientStatus.ACTIVE.value,
        "area": ["employee"],
    }


def test_person_has_one_identity_and_no_profile_link() -> None:
    columns = Person.__table__.columns
    assert "user_id" not in columns
    assert "profile_id" not in columns
    assert columns.username.nullable
    assert columns.password.nullable
    assert columns.date_joined.nullable
    assert [column.key for column in inspect(Person).primary_key] == ["id"]


def test_pending_person_and_account_share_the_same_record(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    pending = people.create(**person_fields("invite@example.test"))
    identity = pending.id
    assert people.login_candidate("invite") is None
    pending.username = "invite"
    pending.password = "host-owned-password-hash"
    pending.date_joined = datetime.now(UTC)
    pending.login_enabled = True
    session.flush()
    signed_in = people.login_candidate("invite")
    assert signed_in is pending
    assert signed_in.id == identity
    assert people.active_person(identity) is pending


def test_deleted_person_cannot_login_or_appear_as_active(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    person = people.create(
        **person_fields("deleted@example.test"),
        username="deleted",
        login_enabled=True,
        password="hash",
        date_joined=datetime.now(UTC),
    )
    person.deleted_on = datetime.now(UTC)
    session.flush()
    assert people.login_candidate("deleted") is None
    assert people.active_person(person.id) is None


def test_incomplete_credentials_are_rejected_by_database(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    fields = person_fields("invalid@example.test")
    savepoint = session.begin_nested()
    with pytest.raises(IntegrityError), savepoint:
        people.create(**fields, username="incomplete")


def test_username_cannot_identify_two_people(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    people.create(
        **person_fields("first@example.test"),
        username="unique-person",
        password="hash",
        date_joined=datetime.now(UTC),
    )
    session.flush()
    fields = person_fields("second@example.test")
    joined_at = datetime.now(UTC)
    savepoint = session.begin_nested()
    with pytest.raises(IntegrityError), savepoint:
        people.create(
            **fields, username="unique-person", password="hash", date_joined=joined_at
        )


def test_disabled_login_retains_the_person_and_history_subject(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    person = people.create(
        **person_fields("disabled@example.test"),
        username="disabled",
        password="hash",
        date_joined=datetime.now(UTC),
        login_enabled=False,
    )
    session.flush()
    assert people.login_candidate("disabled") is None
    assert people.active_person(person.id) is person


def test_login_cannot_be_enabled_without_credentials(session: Session) -> None:
    people = PersonRepository[Person](Person, session)
    fields = person_fields("pending@example.test")
    savepoint = session.begin_nested()
    with pytest.raises(IntegrityError), savepoint:
        people.create(**fields, login_enabled=True)
