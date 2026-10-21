"""Local invitation writes over an owned profile repository."""

from dataclasses import dataclass
from datetime import datetime

from sqlphilosophy.sync.protocols import RepositoryFactory

from platform_core.models.contracts import ProfileModel
from platform_core.repositories.profiles import ProfileRepository
from platform_core.services.base import PlatformService


@dataclass(frozen=True, slots=True)
class InvitationFields:
    email: str
    first_name: str
    last_name: str
    status: str
    area: list[str]


class InvitationService[T: ProfileModel](PlatformService[RepositoryFactory]):
    def __init__(self, repository: ProfileRepository[T]) -> None:
        super().__init__(repository.maybe_factory)
        self.repository = repository

    def create_invitation(
        self,
        *,
        fields: InvitationFields,
        token: str,
        expiration: datetime,
    ) -> T:
        profile_id = self.repository.create_invite(
            email=fields.email,
            first_name=fields.first_name,
            last_name=fields.last_name,
            status=fields.status,
            area=fields.area,
            token=token,
            expiration=expiration,
        )
        invite = self.repository.get_invite_entity(profile_id=profile_id)
        if invite is None:
            raise RuntimeError("invite row missing after insert")
        return invite

    def update_invitation(self, *, profile_id: int, fields: InvitationFields) -> T | None:
        if self.repository.get_invite_entity(profile_id=profile_id) is None:
            return None
        self.repository.update_invite_fields(
            profile_id=profile_id,
            email=fields.email,
            first_name=fields.first_name,
            last_name=fields.last_name,
            status=fields.status,
            area=fields.area,
        )
        return self.repository.get_invite_entity(profile_id=profile_id)
