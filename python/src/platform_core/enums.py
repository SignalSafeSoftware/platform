"""Owned persisted domain values; wire values remain stable."""

from enum import Enum, StrEnum


class StringEnum(StrEnum):
    """Retain established Enum display formatting while using strict string values."""

    def __str__(self) -> str:
        return Enum.__str__(self)

    def __format__(self, format_spec: str) -> str:
        return Enum.__format__(self, format_spec)


class RecipientStatus(StringEnum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class ProfileArea(StringEnum):
    OWNER = "owner"
    AUDITOR = "auditor"
    CONTENT_EDITOR = "content_editor"
    MANAGER = "manager"
    EMPLOYEE = "employee"
    AGENT = "agent"


class ProfileKind(StringEnum):
    USER = "user"
    INVITE = "invite"
