"""Package defaults preserve query scope, seed rules and host transactions."""

from datetime import UTC, datetime
from typing import TypedDict

from sqlalchemy.orm import Session

from platform_core.models.defaults import Department, Profile, User
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.users import UserRepository
from platform_core.services.users import UserService


class SeedArguments(TypedDict):
    username: str
    email: str
    password_hash: str
    first_name: str
    last_name: str
    is_staff: bool
    is_superuser: bool
    date_joined: datetime


def test_department_queries_retain_deleted_filters_and_empty_inputs(
    session: Session,
) -> None:
    departments = DepartmentRepository[Department](Department, session)
    own = departments.create_department(name="HR")
    deleted = departments.create_department(name="Deleted")
    departments.soft_delete(deleted.id)
    assert departments.count_active() == 1
    assert departments.get_id_by_name(name="HR") == own.id
    assert departments.get_id_by_name(name="Deleted") is None
    assert departments.names_by_ids(department_ids=[own.id, deleted.id, 99999]) == {
        own.id: "HR"
    }
    assert departments.names_by_ids(department_ids=[]) == {}


def test_user_seed_upsert_password_and_edit_rules_preserve_existing_values(
    session: Session,
) -> None:
    users = UserRepository[User](User, session)
    args: SeedArguments = {
        "username": "seed",
        "email": "seed@host.test",
        "password_hash": "hash",
        "first_name": "First",
        "last_name": "Last",
        "is_staff": True,
        "is_superuser": False,
        "date_joined": datetime.now(UTC),
    }
    user_id, created = users.upsert_seed_user(**args)
    assert created
    same_id, created = users.upsert_seed_user(**args)
    assert same_id == user_id
    assert not created
    assert users.get_id_by_email("seed@host.test") == user_id
    users.set_password_hash(user_id, "new-hash")
    row = UserService(users).update_user(
        user_id, {"email": "edited@host.test", "password": "denied"}
    )
    assert row is not None
    assert row.password == "new-hash"
    assert row.email == "edited@host.test"
    users.delete_by_usernames([])
    assert users.get(user_id) is not None


def test_local_profile_and_invitation_filters(
    session: Session, profile: Profile, user: User
) -> None:
    profiles = ProfileRepository[Profile](Profile, session)
    deleted = profiles.create_user_profile(
        user_id=user.id,
        department_id=None,
        title="",
        area=[],
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
    )
    profiles.soft_delete(profile_id=deleted, actor_profile_id=profile.id)
    invite = profiles.create_invite(
        email="Invite@host.test",
        first_name="First",
        last_name="Last",
        status="Invited",
        area=[],
        token="opaque",
        expiration=datetime.now(UTC),
    )
    assert profiles.list_active_ids(profile_ids=[profile.id, deleted, 99999]) == [
        profile.id
    ]
    assert profiles.list_active_ids(profile_ids=[]) == []
    assert profiles.get_active_for_user(user_id=user.id) is profile
    assert profiles.get_active_for_user(user_id=99999) is None
    assert profiles.count_invites() == 1
    assert profiles.invite_email_exists(email="invite@host.test")
    assert not profiles.invite_email_exists(
        email="invite@host.test", exclude_profile_id=invite
    )
    profiles.soft_delete(profile_id=invite, actor_profile_id=profile.id)
    assert profiles.count_invites() == 0
    assert not profiles.invite_email_exists(email="invite@host.test")


def test_deleted_by_relationship_updates_target_only(
    session: Session, profile: Profile, user: User
) -> None:
    repository = ProfileRepository[Profile](Profile, session)
    target_id = repository.create_user_profile(
        user_id=user.id,
        department_id=None,
        title="",
        area=[],
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
    )
    target = repository.get(target_id)
    assert target is not None
    target.deleted_by_profile = profile
    session.flush()
    assert target.deleted_by_id == profile.id
    assert profile.deleted_by_id is None
