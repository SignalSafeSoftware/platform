"""Person persistence on the host session; no account policy or transaction owner."""

from datetime import datetime

from sqlalchemy import func
from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.enums import ProfileKind, RecipientStatus
from platform_core.invitations import InvitationFields
from platform_core.models.person import PersonModel


class PersonRepository[T: PersonModel](BaseRepository[T, RepositoryFactory]):
    def current(self, identity: int, *, lock: bool = False) -> T | None:
        query = self.apply_scope(self.statement()).where(self.model.id == identity)
        if lock:
            query = query.with_for_update()
        statement = query.build_select().execution_options(populate_existing=True)
        person: object = self.session.scalars(statement).one_or_none()
        if person is None or isinstance(person, self.model):
            return person
        raise TypeError("Person repository projection returned a different model")

    def login(self, username: str) -> T | None:
        """Lock the candidate; the host verifies credentials and current permissions."""
        return (
            self.apply_scope(self.statement())
            .where(self.model.username == username)
            .with_for_update()
            .scalars()
            .first()
        )

    def login_candidate(self, username: str) -> T | None:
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

    def recovery_candidates(self, email: str) -> list[T]:
        return list(
            self.apply_scope(self.statement())
            .where(
                func.lower(self.model.email) == email.lower(),
                self.model.username.is_not(None),
            )
            .limit(2)
            .scalars()
            .all()
        )

    def username_exists(self, username: str) -> bool:
        return (
            self.find_row(
                criteria=[self.model.username == username], columns=[self.model.id]
            )
            is not None
        )

    def email_exists(self, email: str, *, excluding: int | None = None) -> bool:
        criteria = [
            func.lower(self.model.email) == email,
            self.model.username.is_not(None),
        ]
        if excluding is not None:
            criteria.append(self.model.id != excluding)
        return self.find_row(criteria=criteria, columns=[self.model.id]) is not None

    def invitation_email_exists(
        self, email: str, *, exclude_profile_id: int | None = None
    ) -> bool:
        criteria = [
            self.model.kind == ProfileKind.INVITE.value,
            self.model.deleted_on.is_(None),
            func.lower(self.model.email) == email,
        ]
        if exclude_profile_id is not None:
            criteria.append(self.model.id != exclude_profile_id)
        return self.find_row(criteria=criteria, columns=[self.model.id]) is not None

    def create_invitation(
        self, *, fields: InvitationFields, token: str, expiration: datetime
    ) -> T:
        return self.create(
            kind=ProfileKind.INVITE.value,
            email=fields.email,
            first_name=fields.first_name,
            last_name=fields.last_name,
            title="",
            status=fields.status,
            area=list(fields.area),
            token=token,
            expiration=expiration,
            login_enabled=False,
        )

    def update_invitation(self, *, profile_id: int, fields: InvitationFields) -> T | None:
        person = self.find_entity(
            criteria=(
                self.model.id == profile_id,
                self.model.username.is_(None),
                self.model.deleted_on.is_(None),
            )
        )
        if person is None:
            return None
        person.email, person.first_name, person.last_name = (
            fields.email,
            fields.first_name,
            fields.last_name,
        )
        person.status, person.area = fields.status, list(fields.area)
        self.session.flush()
        return person

    def assign_department(self, *, department_id: int, profile_ids: list[int]) -> int:
        targets = (
            self.apply_scope(self.statement().select_columns(self.model.id))
            .where(self.model.id.in_(profile_ids), self.model.deleted_on.is_(None))
            .build_select()
        )
        return self.update_where(
            criteria=[self.model.id.in_(targets)], values={"department_id": department_id}
        )
