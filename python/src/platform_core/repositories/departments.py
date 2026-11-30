"""Local department persistence; the host selects the session and owns commits."""

from datetime import UTC, datetime

from sqlalchemy import bindparam
from sqlphilosophy.audit.listener import soft_delete
from sqlphilosophy.sql import row_int, row_opt_str
from sqlphilosophy.sync.protocols import RepositoryFactory
from sqlphilosophy.sync.repository import BaseRepository

from platform_core.models.contracts import DepartmentModel


class DepartmentRepository[T: DepartmentModel](BaseRepository[T, RepositoryFactory]):
    def count_active(self) -> int:
        return self.count_scoped(criteria=(self.model.deleted_on.is_(None),))

    def get_id_by_name(self, *, name: str) -> int | None:
        row = self.find_row(
            criteria=(self.model.name == name, self.model.deleted_on.is_(None)),
            columns=(self.model.id,),
        )
        return row_int(row, "id") if row is not None else None

    def names_by_ids(self, *, department_ids: list[int]) -> dict[int, str]:
        if not department_ids:
            return {}
        rows = (
            self.apply_scope(
                self.statement().select_columns(self.model.id, self.model.name)
            )
            .where(
                self.model.deleted_on.is_(None),
                self.model.id.in_(bindparam("dept_ids", expanding=True)),
            )
            .with_params({"dept_ids": list(department_ids)})
            .mappings()
            .all()
        )
        return {row_int(row, "id"): row_opt_str(row, "name") or "" for row in rows}

    def get_active(self, department_id: int) -> T | None:
        return self.find_entity(
            criteria=[self.model.id == department_id, self.model.deleted_on.is_(None)]
        )

    def get_retained(self, department_id: int) -> T | None:
        return self.find_entity(criteria=[self.model.id == department_id])

    def create_department(self, *, name: str, external_id: str = "") -> T:
        now = datetime.now(UTC)
        return self.create(
            name=name, external_id=external_id, created_on=now, updated_on=now
        )

    def soft_delete(self, department_id: int) -> None:
        department = self.get_retained(department_id)
        if department is None:
            raise LookupError("Department is unavailable in the repository scope")
        soft_delete(department)
        self._session.flush()
