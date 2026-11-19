"""Ready-to-use domain models on the default package registry."""

from sqlalchemy import BigInteger, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from platform_core.models.base import PlatformBase
from platform_core.models.contracts import (
    DepartmentModel,
    ProfileModel,
    SignupInvitationModel,
    UserModel,
)
from platform_core.models.person import PersonModel


class Department(PlatformBase, DepartmentModel):
    __tablename__ = "management_department"

    deleted_by_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("management_profile.id", use_alter=True), nullable=True
    )

    profiles: Mapped[list["Profile"]] = relationship(
        "Profile", back_populates="department", foreign_keys="[Profile.department_id]"
    )

    deleted_by_profile: Mapped["Profile | None"] = relationship(
        "Profile", foreign_keys="[Department.deleted_by_id]"
    )


class Profile(PlatformBase, ProfileModel):
    __tablename__ = "management_profile"

    deleted_by_profile: Mapped["Profile | None"] = relationship(
        "Profile", foreign_keys="[Profile.deleted_by_id]", remote_side="[Profile.id]"
    )

    user: Mapped["User | None"] = relationship(
        "User", back_populates="profiles", foreign_keys="[Profile.user_id]"
    )

    department: Mapped["Department | None"] = relationship(
        "Department", back_populates="profiles", foreign_keys="[Profile.department_id]"
    )


class SignupInvitation(PlatformBase, SignupInvitationModel):
    __tablename__ = "management_signupinvite"


class User(PlatformBase, UserModel):
    __tablename__ = "management_user"

    profiles: Mapped[list["Profile"]] = relationship(
        "Profile", back_populates="user", foreign_keys="[Profile.user_id]"
    )


class Person(PlatformBase, PersonModel):
    """Unified identity with optional login credentials."""

    __tablename__ = "management_person"
