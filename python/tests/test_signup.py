"""Direct signup preserves denial ordering, host-selected local roles and rollback."""

from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.orm import Session

from platform_core.enums import ProfileArea
from platform_core.models.defaults import Profile, SignupInvitation, User
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.signup import SignupInvitationRepository
from platform_core.repositories.users import UserRepository
from platform_core.services.signup import SignupService

NOW = datetime(2026, 10, 14, tzinfo=UTC)


@pytest.mark.parametrize(
    "condition,error",
    [
        ("missing", "invalid_token"),
        ("expired", "expired_token"),
        ("taken", "username_taken"),
    ],
)
def test_denial_precedes_security_and_persistence(
    session: Session, condition: str, error: str
) -> None:
    events: list[str] = []

    def password_hash(password: str) -> str:
        events.append(password)
        return "hash"

    users = UserRepository[User](User, session)
    invitations = SignupInvitationRepository[SignupInvitation](SignupInvitation, session)
    if condition != "missing":
        invitations.create_invite(
            email="owner@test.example",
            first_name="First",
            last_name="Last",
            token="opaque",
            expiration=NOW + timedelta(days=1) if condition == "taken" else NOW,
            created_on=NOW,
        )
    if condition == "taken":
        users.create(
            username="owner",
            email="existing@test.example",
            first_name="First",
            last_name="Last",
            password="old",
            is_active=True,
            is_staff=False,
            is_superuser=False,
            date_joined=NOW,
            last_login=None,
        )
    initial = users.count()
    service = SignupService(
        invitations,
        users,
        ProfileRepository[Profile](Profile, session),
        password_hash=password_hash,
        clock=lambda: NOW,
    )
    with pytest.raises(ValueError, match=error):
        service.complete_signup(
            token="opaque",
            username="owner",
            password="secret",
            area=[ProfileArea.EMPLOYEE],
        )
    assert not events
    assert users.count() == initial


@pytest.mark.parametrize("roles", [[], [ProfileArea.OWNER], [ProfileArea.EMPLOYEE]])
def test_local_signup_roles_invite_reuse_and_rollback(
    session: Session, roles: list[ProfileArea]
) -> None:
    events: list[str] = []

    def password_hash(password: str) -> str:
        events.append(password)
        return "host-hash"

    users = UserRepository[User](User, session)
    profiles = ProfileRepository[Profile](Profile, session)
    invitations = SignupInvitationRepository[SignupInvitation](SignupInvitation, session)
    service = SignupService(
        invitations,
        users,
        profiles,
        password_hash=password_hash,
        clock=lambda: NOW,
        token=lambda: "opaque",
    )
    invite = service.reuse_or_create_invite(
        email="owner@test.example", first_name="First", last_name="Last"
    )
    assert (
        service.reuse_or_create_invite(
            email="owner@test.example", first_name="First", last_name="Last"
        )
        is invite
    )
    assert invitations.count() == 1
    old_id = invite.id
    invite.expiration = NOW
    session.flush()
    invite = service.reuse_or_create_invite(
        email="owner@test.example", first_name="First", last_name="Last"
    )
    assert invite.id != old_id
    assert invite.expiration == NOW + timedelta(days=7)
    assert invitations.count() == 1
    user_id, finished, member = service.complete_signup(
        token=invite.token,
        username="owner",
        password="secret",
        area=roles,
    )
    assert finished is invite
    assert member is not None
    assert member.area == [role.value for role in roles]
    assert member.kind == "user"
    assert member.status == "active"
    assert profiles.get_active_for_user(user_id=user_id) is member
    user = users.get(user_id)
    assert user is not None
    assert user.password == "host-hash"
    assert events == ["secret"]
    assert invitations.find_pending_by_token(invite.token) is None
    assert invite.completed_at == NOW
    session.rollback()
    assert users.count() == profiles.count() == invitations.count() == 0


def test_repository_transaction_mismatch_is_rejected() -> None:
    with Session() as own, Session() as foreign:
        invitations = SignupInvitationRepository[SignupInvitation](SignupInvitation, own)
        users = UserRepository[User](User, foreign)
        profiles = ProfileRepository[Profile](Profile, own)
        with pytest.raises(ValueError, match="same session"):
            SignupService(
                invitations, users, profiles, password_hash=lambda password: password
            )
