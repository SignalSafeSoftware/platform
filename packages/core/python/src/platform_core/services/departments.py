"""Local department lifecycle over repositories sharing the host transaction."""

from collections.abc import Mapping

from servicephilosophy import ServiceRepository
from sqlphilosophy.sync.protocols import RepositoryFactory

from platform_core.models.contracts import DepartmentModel
from platform_core.models.person import PersonModel
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.people import PersonRepository

DEPARTMENT_WRITABLE_FIELDS = frozenset({"name", "external_id"})


class DepartmentService[D: DepartmentModel, P: PersonModel](
    ServiceRepository[RepositoryFactory]
):
    def __init__(
        self, repository: DepartmentRepository[D], people: PersonRepository[P]
    ) -> None:
        if repository.session is not people.session:
            raise ValueError("Department repositories must share the same session")
        super().__init__(repository.maybe_factory)
        self.repository = repository
        self.people = people

    def get_department(self, *, department_id: int) -> D | None:
        return self.repository.get_active(department_id)

    def create_department(self, *, name: str, external_id: str = "") -> D:
        created = self.repository.create_department(name=name, external_id=external_id)
        department = self.get_department(department_id=created.id)
        if department is None:
            raise RuntimeError("department row missing after insert")
        return department

    def update_department(
        self, *, department_id: int, patch: Mapping[str, str]
    ) -> D | None:
        if self.get_department(department_id=department_id) is None:
            return None
        updates = {key: patch[key] for key in DEPARTMENT_WRITABLE_FIELDS if key in patch}
        if updates:
            self.repository.update_partial(
                department_id, updates, DEPARTMENT_WRITABLE_FIELDS
            )
        return self.get_department(department_id=department_id)

    def delete_department(self, *, department_id: int) -> bool:
        department = self.repository.get_retained(department_id)
        if department is None:
            return False
        if department.deleted_on is not None:
            return True
        self.repository.soft_delete(department_id)
        return True

    def assign_department(self, *, department_id: int, profile_ids: list[int]) -> int:
        if not profile_ids or self.repository.get_active(department_id) is None:
            return 0
        return self.people.assign_department(
            department_id=department_id, profile_ids=profile_ids
        )
