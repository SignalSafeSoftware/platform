"""Package-owned scalar model definitions; hosts add integration relationships."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    String,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from sqlphilosophy.audit.model import (
    CreatedTimestampModel,
    SoftDeleteModel,
    SoftDeleteTimestampModel,
)
from sqlphilosophy.types import JSONValue

from platform_core.models.base import PlatformContract


class DepartmentModel(SoftDeleteTimestampModel, PlatformContract):
    __abstract__ = True

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)

    deleted_by_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_profile.id"), nullable=True
    )

    name: Mapped[str] = mapped_column(String(120))

    external_id: Mapped[str] = mapped_column(String(120))


class ProfileModel(SoftDeleteModel, PlatformContract):
    __abstract__ = True

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)

    deleted_by_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_profile.id"), nullable=True
    )

    kind: Mapped[str] = mapped_column(String(20))

    user_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_user.id"), nullable=True
    )

    department_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_department.id"), nullable=True
    )

    title: Mapped[str] = mapped_column(String(120))

    status: Mapped[str] = mapped_column(String(10))

    area: Mapped[JSONValue | None] = mapped_column(JSONB, nullable=True)

    email: Mapped[str] = mapped_column(String(254))

    first_name: Mapped[str] = mapped_column(String(150))

    last_name: Mapped[str] = mapped_column(String(150))

    token: Mapped[str | None] = mapped_column(String(64), nullable=True)

    expiration: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class SignupInvitationModel(CreatedTimestampModel, PlatformContract):
    __abstract__ = True

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)

    email: Mapped[str] = mapped_column(String(254))

    first_name: Mapped[str] = mapped_column(String(150))

    last_name: Mapped[str] = mapped_column(String(150))

    token: Mapped[str] = mapped_column(String(64))

    expiration: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class UserModel(PlatformContract):
    __abstract__ = True

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)

    password: Mapped[str] = mapped_column(String(128))

    last_login: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    is_superuser: Mapped[bool] = mapped_column(Boolean)

    username: Mapped[str] = mapped_column(String(150), unique=True)

    first_name: Mapped[str] = mapped_column(String(150))

    last_name: Mapped[str] = mapped_column(String(150))

    email: Mapped[str] = mapped_column(String(254))

    is_staff: Mapped[bool] = mapped_column(Boolean)

    is_active: Mapped[bool] = mapped_column(Boolean)

    date_joined: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
