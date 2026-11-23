"""Real persistence and failure boundaries of the portable platform contracts."""

from datetime import UTC, datetime

import pytest
from sqlalchemy.orm import Session

from platform_core.enums import ProfileArea
from platform_core.models.defaults import Department, Profile, SignupInvitation, User
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.signup import SignupInvitationRepository
from platform_core.repositories.users import UserRepository
from platform_core.services.departments import DepartmentService
from platform_core.services.profiles import ProfileService
from platform_core.services.signup import SignupService, current_time, new_token
from platform_core.services.users import UserService


def test_profile_projection_and_restoration(
    session: Session, profile: Profile, user: User
) -> None:
    repo = ProfileRepository[Profile](Profile, session)
    assert repo.user_has_profile(user_id=user.id)
    assert not repo.user_has_profile(user_id=-1)
    assert repo.get_id_for_user(user_id=user.id) == profile.id
    assert repo.get_id_for_user(user_id=-1) is None
    assert repo.list_ids_for_user(user.id) == [profile.id]
    assert repo.list_ids_for_user(-1) == []
    assert repo.count_active() == 1
    repo.soft_delete(profile_id=profile.id, actor_profile_id=None)
    repo.update_user_profile_fields(
        profile_id=profile.id,
        department_id=None,
        title="Updated",
        area=["employee"],
        email="updated@example.test",
        first_name="New",
        last_name="Name",
    )
    session.refresh(profile)
    assert profile.deleted_on is None
    assert profile.title == "Updated"
    assert profile.email == "updated@example.test"
    assert profile.area == ["employee"]
    repo.clear_department(profile_id=-1)
    repo.update_area(profile_id=-1, area=[])
    repo.update_invite_fields(
        profile_id=-1, email="", first_name="", last_name="", status="", area=[]
    )
    invite_id = repo.create_invite(
        email="invite@example.test",
        first_name="A",
        last_name="B",
        status="Invited",
        area=[],
        token="opaque",
        expiration=current_time(),
    )
    repo.update_invite_fields(
        profile_id=invite_id,
        email="changed@example.test",
        first_name="C",
        last_name="D",
        status="Pending",
        area=["manager"],
    )
    invite = repo.get(invite_id)
    assert invite.email == "changed@example.test"
    assert invite.area == ["manager"]
    repo.delete_by_ids([])
    assert repo.get(invite_id) is invite
    repo.delete_by_ids([invite_id])
    assert repo.get_by_id(invite_id) is None
    assert repo.count_active() == 1


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (None, []),
        ([1, "owner"], ["1", "owner"]),
        ('["owner", 2]', ["owner", "2"]),
        ('"owner"', []),
        ("{invalid", []),
        (4, []),
    ],
)
def test_area_storage_boundary(value: object, expected: list[str]) -> None:
    assert ProfileRepository.parse_area(value) == expected


def test_profile_delete_and_user_patch(
    session: Session, profile: Profile, user: User
) -> None:
    service = ProfileService(ProfileRepository[Profile](Profile, session))
    assert not service.delete_profile(profile_id=-1, actor_profile_id=None)
    assert service.delete_profile(profile_id=profile.id, actor_profile_id=None)
    assert service.delete_profile(profile_id=profile.id, actor_profile_id=None)
    users = UserRepository[User](User, session)
    service_user = UserService(users)
    assert service_user.update_user(user.id, {"password": "denied"}) is user
    assert service_user.update_user(-1, {"email": "unknown@example.test"}) is None
    assert users.get_id_by_email("missing@example.test") is None
    ProfileRepository[Profile](Profile, session).delete_by_ids([profile.id])
    users.delete_by_usernames([user.username])
    assert users.get_by_id(user.id) is None


def test_noop_patches_and_missing_completion(session: Session) -> None:
    service = DepartmentService(
        DepartmentRepository[Department](Department, session),
        ProfileRepository[Profile](Profile, session),
    )
    department = service.create_department(name="Original")
    assert (
        service.update_department(department_id=department.id, patch={"id": "unsafe"})
        is department
    )
    assert department.name == "Original"
    invitations = SignupInvitationRepository[SignupInvitation](SignupInvitation, session)
    invitations.mark_completed("missing", completed_at=current_time())
    assert invitations.count() == 0


def test_signup_readback_failure(session: Session) -> None:
    class MissingInsert(SignupInvitationRepository[SignupInvitation]):
        def create_invite(
            self,
            *,
            email: str,
            first_name: str,
            last_name: str,
            token: str,
            expiration: datetime,
            created_on: datetime,
        ) -> None:
            assert email == "missing@example.test"
            assert first_name == "First"
            assert last_name == "Last"
            assert len(token) >= 32
            assert expiration > created_on

    service = SignupService(
        MissingInsert(SignupInvitation, session),
        UserRepository[User](User, session),
        ProfileRepository[Profile](Profile, session),
        password_hash=lambda password: password,
    )
    with pytest.raises(RuntimeError, match="signup invite was not persisted"):
        service.reuse_or_create_invite(
            email="missing@example.test", first_name="First", last_name="Last"
        )


def test_default_providers_and_enum_contract() -> None:
    before = datetime.now(UTC)
    now = current_time()
    assert before <= now <= datetime.now(UTC)
    token = new_token()
    assert len(token) >= 32
    assert all(character.isalnum() or character in "-_" for character in token)
    assert str(ProfileArea.OWNER) == "ProfileArea.OWNER"
    assert format(ProfileArea.OWNER, ">20") == "   ProfileArea.OWNER"
