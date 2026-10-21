"""Portable users persistence bound to host models and columns; no commits."""

from datetime import datetime

from sqlphilosophy.sql import row_int
from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.models.contracts import UserModel

_PASSWORD_WRITABLE = frozenset({"password"})

_SEED_WRITABLE = frozenset(
    {
        "username",
        "email",
        "password",
        "first_name",
        "last_name",
        "is_staff",
        "is_superuser",
    }
)


class UserRepository[T: UserModel](BaseRepository[T, RepositoryFactory]):
    def get_id_by_username(self, username: str) -> int | None:
        row = self.find_row(
            criteria=(self.model.username == username,), columns=(self.model.id,)
        )
        return row_int(row, "id") if row is not None else None

    def get_id_by_email(self, email: str) -> int | None:
        user = self.first(email=email)
        if user is None:
            return None
        return int(user.id)

    def set_password_hash(self, user_id: int, hashed_password: str) -> None:
        self.update_partial(user_id, {"password": hashed_password}, _PASSWORD_WRITABLE)

    def upsert_seed_user(
        self,
        *,
        username: str,
        email: str,
        password_hash: str,
        first_name: str,
        last_name: str,
        is_staff: bool,
        is_superuser: bool,
        date_joined: datetime,
    ) -> tuple[int, bool]:
        user_id = self.get_id_by_username(username)
        if user_id is None:
            user = self.create(
                username=username,
                password=password_hash,
                first_name=first_name,
                last_name=last_name,
                email=email,
                is_superuser=is_superuser,
                is_staff=is_staff,
                is_active=True,
                date_joined=date_joined,
                last_login=None,
            )
            return int(user.id), True
        self.update_partial(
            user_id,
            {
                "email": email,
                "password": password_hash,
                "first_name": first_name,
                "last_name": last_name,
                "is_staff": is_staff,
                "is_superuser": is_superuser,
            },
            _SEED_WRITABLE,
        )
        return user_id, False

    def delete_by_usernames(self, usernames: tuple[str, ...] | list[str]) -> None:
        if not usernames:
            return
        self.delete_where(criteria=[self.model.username.in_(usernames)])

    def flush_pending_writes(self) -> None:
        self._session.flush()
