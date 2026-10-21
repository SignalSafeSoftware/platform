"""User edit rules over an owned domain repository."""

from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.types import RowMapping

from platform_core.models.contracts import UserModel
from platform_core.repositories.users import UserRepository
from platform_core.services.base import PlatformService

WRITABLE_FIELDS = frozenset(
    [
        "email",
        "first_name",
        "is_active",
        "is_staff",
        "last_name",
        "phone_number",
        "username",
    ]
)


class UserService[T: UserModel](PlatformService[RepositoryFactory]):
    def __init__(self, repository: UserRepository[T]) -> None:
        super().__init__(repository.maybe_factory)
        self.repository = repository

    def update_user(self, obj_id: int, fields: RowMapping) -> T | None:
        updates = {key: value for key, value in fields.items() if key in WRITABLE_FIELDS}
        if not updates:
            return self.repository.get_by_id(obj_id)
        if self.repository.update_partial(obj_id, updates, WRITABLE_FIELDS) == 0:
            return None
        self.repository.flush_pending_writes()
        return self.repository.get_by_id(obj_id)
