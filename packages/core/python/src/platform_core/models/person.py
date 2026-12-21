"""One learner identity with optional account credentials, independent of host policy."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    false,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, declared_attr, mapped_column
from sqlphilosophy.audit.model import SoftDeleteModel
from sqlphilosophy.types import JSONValue

from platform_core.models.base import PlatformContract


class PersonModel(SoftDeleteModel, PlatformContract):
    """A person exists before invitation acceptance and after account deactivation."""

    __abstract__ = True

    @declared_attr.directive
    def __table_args__(cls) -> tuple[CheckConstraint, ...]:
        return (
            CheckConstraint(
                "(username IS NULL AND password IS NULL AND date_joined IS NULL) OR "
                "(username IS NOT NULL AND password IS NOT NULL "
                "AND date_joined IS NOT NULL)",
                name="person_complete_credentials",
            ),
            CheckConstraint(
                "NOT login_enabled OR (username IS NOT NULL AND password IS NOT NULL)",
                name="person_enabled_credentials",
            ),
        )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    deleted_by_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_person.id"), nullable=True
    )
    first_name: Mapped[str] = mapped_column(String(150))
    last_name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254))
    title: Mapped[str] = mapped_column(String(120))
    department_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_department.id"), nullable=True
    )
    kind: Mapped[str] = mapped_column(String(20), default="invite")
    token: Mapped[str | None] = mapped_column(String(64), nullable=True)
    expiration: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    status: Mapped[str] = mapped_column(String(10))
    area: Mapped[JSONValue | None] = mapped_column(JSONB, nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_staff: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    is_superuser: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false()
    )
    login_enabled: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false()
    )
    username: Mapped[str | None] = mapped_column(String(150), unique=True, nullable=True)
    password: Mapped[str | None] = mapped_column(String(128), nullable=True)
    date_joined: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_login: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
