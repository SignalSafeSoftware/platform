# Platform models and Person persistence

The Python 0.6.0 release completes the unified customer Person API.
It owns Person, Department, independent staff User, and retained SignupInvitation
contracts/default mappings. A customer has one Person before invitation acceptance,
after account activation, and after login is disabled. Hosts keep their own registries,
tenant-bound session, authorization, transaction boundaries and integration relationships.

`PersonRepository` owns current/locked identity loading, login candidate selection,
recovery lookup, invitation field writes, duplicate checks and department assignment.
`DepartmentService` composes DepartmentRepository and PersonRepository sharing the
same session. Repository reads apply the host scope. Login selection deliberately does
not authorize an account: the host still verifies password, current roles, staff/customer
realm, account/session revocation and tenant/database identity.

No notification, token, password hashing, assignment or HTTP transport policy moves into
this package. The host owns invitation capabilities and acceptance orchestration, locks,
last-owner protection, audit/outbox records, many-department membership and course setup.
`InvitationFields` is imported from `platform_core.invitations`.

This is an intentional 0.6 breaking retirement: ProfileModel/Profile and the old separate
Profile/User repositories/services, two-row SignupService and old InvitationService are
removed without forwarding aliases. Replace their actual operations with Person APIs;
never migrate stored IDs or history merely to change Python imports. UserModel remains
for staff accounts and SignupInvitationModel remains for retained signup history.
Department deletion actors now target Person; hosts already using that mapping require
no schema change. Other consumers must coordinate their own migration before adoption.

Run Ruff, strict mypy and the complete test suite against explicitly disposable PostgreSQL.
Coverage remains 100%. Build wheel/sdist into an isolated output directory and run
`scripts/check_python_artifact.py` with `PLATFORM_ARTIFACT_DIRECTORY` set to that directory.
This candidate has not been published and does not repin any host registry dependency.
