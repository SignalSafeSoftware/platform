"""Profile persistence over owned model contracts; no commits."""

import json
from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import bindparam, func, literal
from sqlphilosophy.audit.listener import soft_delete
from sqlphilosophy.sql import row_int
from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.enums import ProfileKind, RecipientStatus
from platform_core.models.contracts import ProfileModel

_USER_PROFILE_WRITABLE = frozenset(
    {
        "department_id",
        "title",
        "status",
        "area",
        "email",
        "first_name",
        "last_name",
        "deleted_on",
        "deleted_by_id",
    }
)

_INVITE_PROFILE_WRITABLE = frozenset(
    {"email", "first_name", "last_name", "status", "area"}
)


class ProfileRepository[T: ProfileModel](BaseRepository[T, RepositoryFactory]):
    def user_has_profile(self, *, user_id: int) -> bool:
        return self.get_active_for_user(user_id=user_id) is not None

    def list_active_ids(self, *, profile_ids: list[int]) -> list[int]:
        from sqlalchemy import bindparam

        rows = (
            self.statement()
            .select_columns(self.model.id)
            .where(
                self.model.id.in_(bindparam("profile_ids", expanding=True)),
                self.model.deleted_on.is_(None),
            )
            .with_params({"profile_ids": list(profile_ids)})
            .mappings()
            .all()
        )
        return [row_int(row, "id") for row in rows]

    def get_id_for_user(self, *, user_id: int) -> int | None:
        row = (
            self.statement()
            .select_columns(self.model.id)
            .where(self.model.user_id == user_id)
            .limit(1)
            .mappings()
            .first()
        )
        if row is None:
            return None
        return row_int(row, "id")

    def get_active_for_user(self, *, user_id: int) -> T | None:
        return self.find_entity(
            criteria=(
                self.model.user_id == user_id,
                self.model.deleted_on.is_(None),
            )
        )

    def list_ids_for_user(self, user_id: int) -> list[int]:
        rows = (
            self.statement()
            .select_columns(self.model.id)
            .where(self.model.user_id == user_id)
            .mappings()
            .all()
        )
        return [row_int(row, "id") for row in rows]

    def delete_by_ids(self, profile_ids: Sequence[int]) -> None:
        if not profile_ids:
            return
        self.delete_many(list(profile_ids))

    def count_active(self) -> int:
        return (
            self.statement()
            .select_entity()
            .where(self.model.deleted_on.is_(None))
            .count()
        )

    def invite_email_exists(
        self, *, email: str, exclude_profile_id: int | None = None
    ) -> bool:
        criteria = [
            self.model.user_id.is_(None),
            self.model.deleted_on.is_(None),
            func.lower(self.model.email) == func.lower(email),
        ]
        if exclude_profile_id is not None:
            criteria.append(self.model.id != exclude_profile_id)
        return (
            self.statement()
            .select_columns(literal(1))
            .where(*criteria)
            .limit(1)
            .mappings()
            .first()
            is not None
        )

    def count_invites(self) -> int:
        return (
            self.statement()
            .select_entity()
            .where(
                self.model.user_id.is_(None),
                self.model.deleted_on.is_(None),
            )
            .count()
        )

    def create_user_profile(
        self,
        *,
        user_id: int,
        department_id: int | None,
        title: str,
        area: list[str],
        email: str,
        first_name: str,
        last_name: str,
    ) -> int:
        profile = self.create(
            kind=ProfileKind.USER.value,
            user_id=user_id,
            department_id=department_id,
            title=title,
            status=RecipientStatus.ACTIVE.value,
            area=list(area),
            email=email,
            first_name=first_name,
            last_name=last_name,
            token=None,
            expiration=None,
            deleted_on=None,
            deleted_by_id=None,
        )
        return int(profile.id)

    def update_user_profile_fields(
        self,
        *,
        profile_id: int,
        department_id: int | None,
        title: str,
        area: list[str],
        email: str,
        first_name: str,
        last_name: str,
    ) -> None:
        self.update_partial(
            profile_id,
            {
                "department_id": department_id,
                "title": title,
                "status": RecipientStatus.ACTIVE.value,
                "area": list(area),
                "email": email,
                "first_name": first_name,
                "last_name": last_name,
                "deleted_on": None,
                "deleted_by_id": None,
            },
            _USER_PROFILE_WRITABLE,
        )

    def create_invite(
        self,
        *,
        email: str,
        first_name: str,
        last_name: str,
        status: str,
        area: list[str],
        token: str,
        expiration: datetime,
    ) -> int:
        profile = self.create(
            kind=ProfileKind.INVITE.value,
            user_id=None,
            email=email,
            first_name=first_name,
            last_name=last_name,
            status=status,
            area=list(area),
            token=token,
            expiration=expiration,
            title="",
        )
        return int(profile.id)

    def update_invite_fields(
        self,
        *,
        profile_id: int,
        email: str,
        first_name: str,
        last_name: str,
        status: str,
        area: list[str],
    ) -> None:
        if self.first(id=profile_id) is None:
            return
        self.update_partial(
            profile_id,
            {
                "email": email,
                "first_name": first_name,
                "last_name": last_name,
                "status": status,
                "area": list(area),
            },
            _INVITE_PROFILE_WRITABLE,
        )

    def clear_department(self, *, profile_id: int) -> None:
        if self.first(id=profile_id) is None:
            return
        self.update_partial(
            profile_id, {"department_id": None}, frozenset({"department_id"})
        )

    def update_area(self, *, profile_id: int, area: list[str]) -> None:
        if self.first(id=profile_id) is None:
            return
        self.update_partial(
            profile_id,
            {"area": list(area)},
            frozenset({"area"}),
        )

    def assign_department(self, *, profile_ids: list[int], department_id: int) -> int:
        return self.update_where(
            criteria=[
                self.model.id.in_(bindparam("pids", expanding=True)),
                self.model.deleted_on.is_(None),
            ],
            values={"department_id": department_id},
            params={"pids": list(profile_ids)},
        )

    @staticmethod
    def parse_area(value: object) -> list[str]:
        if value is None:
            return []
        if isinstance(value, list):
            return [str(v) for v in value]
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                if isinstance(parsed, list):
                    return [str(v) for v in parsed]
            except json.JSONDecodeError:
                return []
        return []

    def get_user_profile_entity(self, *, profile_id: int) -> T | None:
        return self.find_entity(
            criteria=(
                self.model.id == profile_id,
                self.model.user_id.is_not(None),
                self.model.deleted_on.is_(None),
            )
        )

    def get_invite_entity(self, *, profile_id: int) -> T | None:
        return self.find_entity(
            criteria=(
                self.model.id == profile_id,
                self.model.user_id.is_(None),
                self.model.deleted_on.is_(None),
            )
        )

    def soft_delete(self, *, profile_id: int, actor_profile_id: int | None) -> None:
        soft_delete(self.get(profile_id), actor=actor_profile_id)
        self._session.flush()
