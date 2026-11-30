"""Typed invitation field values; hosts authorize roles and issue capabilities."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class InvitationFields:
    email: str
    first_name: str
    last_name: str
    status: str
    area: list[str]
