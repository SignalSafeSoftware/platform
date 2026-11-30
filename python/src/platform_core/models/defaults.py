"""Ready-to-use Person identities and administration records on one registry."""

from sqlalchemy import BigInteger, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from platform_core.models.base import PlatformBase
from platform_core.models.contracts import (
    DepartmentModel,
    SignupInvitationModel,
    UserModel,
)
from platform_core.models.person import PersonModel


class Department(PlatformBase, DepartmentModel):
    __tablename__ = "management_department"

    deleted_by_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_person.id", use_alter=True), nullable=True
    )
    people: Mapped[list["Person"]] = relationship(
        "Person", back_populates="department", foreign_keys="[Person.department_id]"
    )
    deleted_by_person: Mapped["Person | None"] = relationship(
        "Person", foreign_keys="[Department.deleted_by_id]"
    )


class Person(PlatformBase, PersonModel):
    __tablename__ = "management_person"

    department: Mapped["Department | None"] = relationship(
        "Department", back_populates="people", foreign_keys="[Person.department_id]"
    )
    deleted_by_person: Mapped["Person | None"] = relationship(
        "Person", foreign_keys="[Person.deleted_by_id]", remote_side="[Person.id]"
    )


class SignupInvitation(PlatformBase, SignupInvitationModel):
    """Retained signup history; customer invitation capabilities remain host-owned."""

    __tablename__ = "management_signupinvite"


class User(PlatformBase, UserModel):
    """Separate staff account contract; never a second customer Person identity."""

    __tablename__ = "management_user"
