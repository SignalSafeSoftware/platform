"""Persistence for the single person identity; the host owns account authorization."""

from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.enums import RecipientStatus
from platform_core.models.person import PersonModel


class PersonRepository[T: PersonModel](BaseRepository[T, RepositoryFactory]):
    def login_candidate(self, username: str) -> T | None:
        """Only an active person with complete credentials can authenticate."""
        return self.find_entity(
            criteria=(
                self.model.username == username,
                self.model.login_enabled.is_(True),
                self.model.password.is_not(None),
                self.model.status == RecipientStatus.ACTIVE.value,
                self.model.deleted_on.is_(None),
            )
        )

    def active_person(self, person_id: int) -> T | None:
        return self.find_entity(
            criteria=(
                self.model.id == person_id,
                self.model.status == RecipientStatus.ACTIVE.value,
                self.model.deleted_on.is_(None),
            )
        )
