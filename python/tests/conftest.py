"""Real database fixtures for the shipped default domain models."""

import os
from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from platform_core.models.base import PlatformBase
from platform_core.models.defaults import Profile, User
from platform_core.repositories.profiles import ProfileRepository
from platform_core.repositories.users import UserRepository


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


@pytest.fixture
def user(session: Session) -> User:
    return UserRepository(User, session).create(
        username="member",
        email="member@test.example",
        first_name="First",
        last_name="Last",
        password="host-hash",
        is_active=True,
        is_staff=False,
        is_superuser=False,
        date_joined=datetime.now(UTC),
        last_login=None,
    )


@pytest.fixture
def profile(session: Session, user: User) -> Profile:
    repository = ProfileRepository[Profile](Profile, session)
    profile_id = repository.create_user_profile(
        user_id=user.id,
        department_id=None,
        title="",
        area=[],
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
    )
    result = repository.get(profile_id)
    assert result is not None
    return result
