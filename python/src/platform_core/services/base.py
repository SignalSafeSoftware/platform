"""Overridable identity/profile/invitation services on servicePhilosophy."""

from datetime import UTC, datetime

from servicephilosophy import ServiceRepository


class PlatformService[FactoryT](ServiceRepository[FactoryT]):
    """Shared service foundation and invitation expiry; hosts may override policy."""

    @staticmethod
    def invitation_expired(expiration: datetime | None, *, now: datetime) -> bool:
        if expiration is None:
            return True
        if expiration.tzinfo is None:
            expiration = expiration.replace(tzinfo=UTC)
        return now >= expiration
