"""Profile editing and deletion over an owned repository."""

from dataclasses import dataclass

from sqlphilosophy.sync.protocols import RepositoryFactory

from platform_core.models.contracts import ProfileModel
from platform_core.repositories.profiles import ProfileRepository
from platform_core.services.base import PlatformService

PROFILE_WRITABLE_FIELDS = frozenset({"status", "title", "department_id"})


@dataclass(frozen=True, slots=True)
class ProfilePatch:
    area: list[str] | None = None
    status: str | None = None
    department_id: int | None = None
    title: str | None = None
    clear_department: bool = False


class ProfileService[T: ProfileModel](PlatformService[RepositoryFactory]):
    def __init__(self, repository: ProfileRepository[T]) -> None:
        super().__init__(repository.maybe_factory)
        self.repository = repository

    def update_profile(self, *, profile_id: int, patch: ProfilePatch) -> T | None:
        if self.repository.get_user_profile_entity(profile_id=profile_id) is None:
            return None
        if patch.clear_department:
            self.repository.clear_department(profile_id=profile_id)
        fields: dict[str, str | int] = {}
        if patch.status is not None:
            fields["status"] = patch.status
        if patch.title is not None:
            fields["title"] = patch.title
        if patch.department_id is not None and not patch.clear_department:
            fields["department_id"] = patch.department_id
        if fields:
            self.repository.update_partial(profile_id, fields, PROFILE_WRITABLE_FIELDS)
        if patch.area is not None:
            self.repository.update_area(profile_id=profile_id, area=patch.area)
        return self.repository.get_user_profile_entity(profile_id=profile_id)

    def delete_profile(self, *, profile_id: int, actor_profile_id: int | None) -> bool:
        profile = self.repository.get_by_id(profile_id)
        if profile is None:
            return False
        if profile.deleted_on is not None:
            return True
        self.repository.soft_delete(
            profile_id=profile_id, actor_profile_id=actor_profile_id
        )
        return True
