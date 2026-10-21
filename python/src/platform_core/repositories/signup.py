"""Signup invitation persistence, with caller-owned locking and transactions."""

from datetime import datetime

from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.models.contracts import SignupInvitationModel


class SignupInvitationRepository[T: SignupInvitationModel](
    BaseRepository[T, RepositoryFactory]
):
    def find_active_by_email(self, email: str) -> T | None:
        return self.find_entity(
            criteria=(self.model.email == email, self.model.completed_at.is_(None))
        )

    def delete_for_email(self, email: str) -> None:
        self.delete_where(criteria=[self.model.email == email])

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
        self.create(
            email=email,
            first_name=first_name,
            last_name=last_name,
            token=token,
            expiration=expiration,
            created_on=created_on,
        )

    def find_pending_by_token(self, token: str) -> T | None:
        return self.find_entity(
            criteria=(self.model.token == token, self.model.completed_at.is_(None)),
            lock=True,
        )

    def mark_completed(self, token: str, *, completed_at: datetime) -> None:
        invite = self.first(token=token)
        if invite is not None:
            self.update_partial(
                invite.id, {"completed_at": completed_at}, frozenset({"completed_at"})
            )
