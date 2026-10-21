"""Scoped write rejection, field precedence and invitation readback."""

from datetime import UTC, datetime

import pytest
from sqlalchemy.orm import Session

from platform_core.models.defaults import Department, Profile
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.services.invitations import InvitationFields, InvitationService
from platform_core.services.profiles import ProfilePatch, ProfileService


def test_missing_scoped_profile_prevents_all_writes(
    session: Session, profile: Profile
) -> None:
    service = ProfileService(ProfileRepository[Profile](Profile, session))
    assert (
        service.update_profile(
            profile_id=profile.id + 10000,
            patch=ProfilePatch(area=["Admin"], status="Suspended", clear_department=True),
        )
        is None
    )
    assert (
        profile.area == []
        and profile.status == "active"
        and profile.department_id is None
    )


def test_clear_department_wins_and_empty_area_is_written(
    session: Session, profile: Profile
) -> None:
    department = DepartmentRepository[Department](Department, session).create_department(
        name="HR", external_id=""
    )
    profile.department_id = department.id
    profile.area = ["Admin"]
    session.flush()
    result = ProfileService(ProfileRepository[Profile](Profile, session)).update_profile(
        profile_id=profile.id,
        patch=ProfilePatch(
            area=[],
            status="Active",
            title="",
            department_id=department.id,
            clear_department=True,
        ),
    )
    assert (
        result is profile
        and profile.area == []
        and profile.department_id is None
        and profile.title == ""
    )


def test_omitted_fields_do_not_write_and_department_can_be_assigned(
    session: Session, profile: Profile
) -> None:
    service = ProfileService(ProfileRepository[Profile](Profile, session))
    assert service.update_profile(profile_id=profile.id, patch=ProfilePatch()) is profile
    department = DepartmentRepository[Department](Department, session).create_department(
        name="HR", external_id=""
    )
    assert (
        service.update_profile(
            profile_id=profile.id,
            patch=ProfilePatch(department_id=department.id),
        )
        is profile
    )
    assert profile.department_id == department.id and profile.area == []


def invitation_fields() -> InvitationFields:
    return InvitationFields("User@host.test", "First", "Last", "Invited", [])


def test_invitation_preserves_host_values_and_result(session: Session) -> None:
    service = InvitationService(ProfileRepository[Profile](Profile, session))
    fields = invitation_fields()
    expiration = datetime(2026, 10, 14, tzinfo=UTC)
    created = service.create_invitation(
        fields=fields,
        token="opaque-host-token",
        expiration=expiration,
    )
    assert (
        created.email == fields.email
        and created.token == "opaque-host-token"
        and created.expiration == expiration
    )
    assert service.update_invitation(profile_id=created.id, fields=fields) is created
    assert (
        created.area == []
        and created.first_name == "First"
        and created.last_name == "Last"
    )


def test_missing_invitation_rejects_update_and_failed_insert_projection(
    session: Session,
) -> None:
    class Missing(ProfileRepository[Profile]):
        def get_invite_entity(self, *, profile_id: int) -> Profile | None:
            assert profile_id > 0
            return None

    service = InvitationService(Missing(Profile, session))
    assert service.update_invitation(profile_id=9999, fields=invitation_fields()) is None
    assert ProfileRepository[Profile](Profile, session).count_invites() == 0
    with pytest.raises(RuntimeError, match="invite row missing after insert"):
        service.create_invitation(
            fields=invitation_fields(),
            token="opaque-host-token",
            expiration=datetime(2026, 10, 14, tzinfo=UTC),
        )
