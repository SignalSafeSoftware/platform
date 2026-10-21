"""Default registry and typed abstract field contracts."""

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase


class PlatformContract(DeclarativeBase):
    """Unmapped contract registry; consumers choose their own concrete registry."""


class PlatformBase(DeclarativeBase):
    """Default platform persistence registry."""

    metadata = MetaData(
        naming_convention={
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s"
        }
    )
