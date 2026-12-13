"""Real disposable PostgreSQL fixtures for Person identity and department behavior."""

import os
from collections.abc import Iterator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from platform_core.models.base import PlatformBase


@pytest.fixture
def session() -> Iterator[Session]:
    url = os.environ.get("DOMAIN_DATABASE_URL")
    if not url:
        pytest.skip("Set DOMAIN_DATABASE_URL to a disposable PostgreSQL database")
    engine = create_engine(url.replace("postgresql://", "postgresql+psycopg2://", 1))
    PlatformBase.metadata.create_all(engine)
    with Session(engine) as current:
        yield current
        current.rollback()
    engine.dispose()
