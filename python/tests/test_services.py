"""Invitation expiration boundaries."""

from datetime import UTC, datetime, timedelta

from platform_core.services.base import PlatformService


def test_invitation_boundary_and_naive_utc() -> None:
    now = datetime(2026, 10, 13, tzinfo=UTC)
    assert PlatformService[None].invitation_expired(None, now=now)
    assert PlatformService[None].invitation_expired(now, now=now)
    assert PlatformService[None].invitation_expired(now.replace(tzinfo=None), now=now)
    assert not PlatformService[None].invitation_expired(
        now + timedelta(seconds=1), now=now
    )
