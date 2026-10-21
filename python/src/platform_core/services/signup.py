"""Signup domain workflow; only entropy, password hashing and time are providers."""

import secrets
from collections.abc import Callable, Sequence
from datetime import UTC, datetime, timedelta

from sqlphilosophy.sync.protocols import RepositoryFactory

from platform_core.enums import ProfileArea
from platform_core.models.contracts import (
    ProfileModel,
    SignupInvitationModel,
    UserModel,
)
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.signup import SignupInvitationRepository
from platform_core.repositories.users import UserRepository
from platform_core.services.base import PlatformService


def current_time() -> datetime:
    return datetime.now(UTC)


def new_token() -> str:
    return secrets.token_urlsafe(32)


class SignupService[
    I: SignupInvitationModel,
    U: UserModel,
    P: ProfileModel,
](PlatformService[RepositoryFactory]):
    def __init__(
        self,
        invitations: SignupInvitationRepository[I],
        users: UserRepository[U],
        profiles: ProfileRepository[P],
        *,
        password_hash: Callable[[str], str],
        clock: Callable[[], datetime] = current_time,
        token: Callable[[], str] = new_token,
    ) -> None:
        session = invitations.session
        if any(repository.session is not session for repository in (users, profiles)):
            raise ValueError("Signup repositories must share the same session")
        super().__init__(invitations.maybe_factory)
        self.invitations = invitations
        self.users = users
        self.profiles = profiles
        self.password_hash = password_hash
        self.clock = clock
        self.token = token

    def reuse_or_create_invite(self, *, email: str, first_name: str, last_name: str) -> I:
        existing = self.invitations.find_active_by_email(email)
        if existing is not None and not self.invitation_expired(
            existing.expiration, now=self.clock()
        ):
            return existing
        self.invitations.delete_for_email(email)
        token = self.token()
        expiration = self.clock() + timedelta(days=7)
        created = self.clock()
        self.invitations.create_invite(
            email=email,
            first_name=first_name,
            last_name=last_name,
            token=token,
            expiration=expiration,
            created_on=created,
        )
        self.invitations.session.flush()
        invite = self.invitations.find_active_by_email(email)
        if invite is None:
            raise RuntimeError("signup invite was not persisted")
        return invite

    def complete_signup(
        self, *, token: str, username: str, password: str, area: Sequence[ProfileArea]
    ) -> tuple[int, I, P]:
        invite = self.invitations.find_pending_by_token(token)
        if invite is None:
            raise ValueError("invalid_token")
        if self.invitation_expired(invite.expiration, now=self.clock()):
            raise ValueError("expired_token")
        if self.users.exists_where(username=username):
            raise ValueError("username_taken")
        user = self.users.create(
            username=username,
            email=invite.email,
            first_name=invite.first_name,
            last_name=invite.last_name,
            password=self.password_hash(password),
            is_active=True,
            is_staff=False,
            is_superuser=False,
            date_joined=self.clock(),
            last_login=None,
        )
        profile_id = self.profiles.create_user_profile(
            user_id=user.id,
            department_id=None,
            title="",
            area=[value.value for value in area],
            email=invite.email,
            first_name=invite.first_name,
            last_name=invite.last_name,
        )
        self.invitations.mark_completed(token, completed_at=self.clock())
        self.invitations.session.flush()
        return user.id, invite, self.profiles.get(profile_id)
