# Platform models and services

Python 0.4.1 is the maintenance candidate for the published Company-free API. It owns four Company-free defaults:
User, Profile, Department and SignupInvitation. Company models, company repositories and
company services have moved out of this portable package. No compatibility aliases remain.
TypeScript remains independently versioned at 0.1.0 and its form contracts are unchanged.

```python
from platform_core.models.defaults import Department, Profile
from platform_core.repositories.departments import DepartmentRepository
from platform_core.repositories.profiles import ProfileRepository
from platform_core.services.departments import DepartmentService

service = DepartmentService(
    DepartmentRepository(Department, session), ProfileRepository(Profile, session)
)
department = service.create_department(name="Operations")
```

The host authenticates/authorizes the actor and supplies a tenant-bound session. All
repositories in a service must share it. Services neither commit nor send notifications.
Local profile IDs, roles, account/deletion status, deletion actors and department/user
relationships remain. Repositories no longer accept Company arguments: use get_active_for_user,
get_user_profile_entity, create_user_profile, list_active_ids and local department methods.
Missing/deleted rows remain unavailable. Usernames have local database uniqueness.

`SignupService` takes invitation, user and profile repositories plus a password-hash provider.
`complete_signup(token=..., username=..., password=..., area=[ProfileArea.EMPLOYEE])` returns
`(user_id, invitation, profile)`. The host must authorize the explicit roles. OWNER is reserved
for authorized provisioning; an explicitly empty role set grants no role. Expiry, token locking,
denial ordering, invitation reuse and caller-owned rollback remain. Customer signup never
creates a Company. New profiles use kind=user; preserve roles/history when transforming legacy
company_user values during extraction. Site provisioning belongs to DeliveryPlus administration.

Field contracts compose onto a host declarative base; PlatformBase supplies usable standalone
mappings. These are new customer schemas, not migrations for an existing shared database.
Existing hosts must retain the previous 0.3.0 artifact until they adopt tenant-bound
sessions/authentication. Never remove row-level scope from a shared-database runtime in isolation.

Run Ruff, strict mypy and all tests against explicitly disposable PostgreSQL; build clean
wheel/sdist artifacts and run scripts/check_python_artifact.py before repinning a host.
