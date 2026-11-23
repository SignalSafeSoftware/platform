"""Preserve department denial, patch allowlist, idempotence and readback failure."""

import pytest
from sqlalchemy.orm import Session

from platform_core.models.defaults import Department, Profile
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.services.departments import DepartmentService


def test_scoped_department_workflow(session: Session, profile: Profile) -> None:
    repository = DepartmentRepository[Department](Department, session)
    service = DepartmentService(repository, ProfileRepository[Profile](Profile, session))
    department = service.create_department(name="HR")
    missing_id = department.id + 10000
    assert department.name == "HR"
    assert (
        service.update_department(department_id=missing_id, patch={"name": "No"}) is None
    )
    assert department.name == "HR"
    result = service.update_department(
        department_id=department.id,
        patch={"name": "IT", "id": str(missing_id)},
    )
    assert result is department
    assert department.name == "IT"
    assert not service.delete_department(department_id=missing_id)
    assert service.assign_department(department_id=department.id, profile_ids=[]) == 0
    assert (
        service.assign_department(department_id=department.id, profile_ids=[profile.id])
        == 1
    )
    session.refresh(profile)
    assert profile.department_id == department.id
    assert service.delete_department(department_id=department.id)
    assert service.delete_department(department_id=department.id)
    assert not service.delete_department(department_id=missing_id)


def test_missing_insert_is_failure(session: Session) -> None:
    class Missing(DepartmentRepository[Department]):
        def get_active(self, department_id: int) -> Department | None:
            assert department_id > 0
            return None

    service = DepartmentService(
        Missing(Department, session), ProfileRepository[Profile](Profile, session)
    )
    with pytest.raises(RuntimeError, match="department row missing after insert"):
        service.create_department(name="HR")


def test_department_repositories_must_share_transaction() -> None:
    with (
        Session() as own,
        Session() as foreign,
        pytest.raises(ValueError, match="same session"),
    ):
        DepartmentService(
            DepartmentRepository(Department, own), ProfileRepository(Profile, foreign)
        )
