# platform-core current state

Python `signalsafe-platform-core@0.6.0` and TypeScript `@signalsafe/platform-core@0.1.3` are independently versioned releases. Python now models a customer identity as one Person row. The portable package contains no Company model or separate customer Profile workflow. Local review archives do not change DeliveryPlus registry dependencies or establish publication/deployment.

## Python ownership

| Defining owner | Current responsibility |
| --- | --- |
| `models/person.py` | Person field contract: customer identity, login/invitation state, role values, optional department and retained actor metadata. |
| `models/contracts.py` | Department, independent staff User and retained SignupInvitation field contracts. Department deletion actors refer to Person. |
| `models/defaults.py` | Standalone Person/Department relationships and independent staff/history mappings on PlatformBase. Hosts may compose the same contracts on their own registry. |
| `repositories/people.py` | Scoped Person lookup and locking, login candidates, recovery candidates, uniqueness checks, invitation row persistence and scoped department assignment. |
| `invitations.py` | Explicit immutable InvitationFields passed into invitation persistence; hosts supply the token and expiration. |
| `repositories/departments.py`, `services/departments.py` | Department name/external-ID changes, active/retained lookup, soft deletion and same-session Person assignment. |

The default registry is useful for standalone package tests. DeliveryPlus binds Person and Department on its authenticated customer registry; its small CustomerPersonRepository supplies the actual model/session/factory. Persisted role/status/kind values and genuine Person/Department/audit references remain contracts. Their historical naming does not recreate a separate Profile entity.

A repository lookup does not authorize an action. Hosts still select the trusted customer database, authenticate credentials/tokens, enforce roles and writable operations, choose locks, coordinate receipt/idempotency records, own assigned-course and notification/outbox behavior, and commit or roll back the transaction. Staff User identity remains separate from workspace Person identity. The package does not introduce a generic Tenant ORM model or an application API endpoint.

## Explicit 0.6 retirement

The removed customer surfaces are ProfileModel/default Profile, Profile/User/Signup repository workflows and the former ProfileService/UserService/SignupService/InvitationService implementations. The former two-row customer signup flow is superseded by the host's single-Person onboarding transaction. InvitationFields has its defining module above; no forwarding alias restores an old import.

UserModel and SignupInvitationModel remain because independent staff identity and retained signup/history data still have supported consumers. Removing the old customer services does not authorize deleting their persisted history or weakening staff/customer separation. See [Python usage and retirement boundary](../python/docs/README.md).

## TypeScript ownership

Direct exports are `/profiles` for controlled profile form values, `/invitations` for invitation expiry, `/nativeText` for PostgreSQL-compatible strings, `/operationId` for operation identities, and `/timestampMicros` for exact authored timestamp comparison. These are portable values/helpers; they contain no React, learning-domain, HTTP or persistence dependency. ProfileFormValues remains a UI value contract rather than a separate Python Profile model. See [TypeScript usage](../typescript/docs/README.md).

## Candidate verification and adoption

The Python owner passed Ruff, strict mypy, 16 disposable PostgreSQL 14 tests with unchanged 100% statement/branch coverage, and an isolated normal wheel installation using SQL Philosophy 0.4.0 and SQLAlchemy 2.1.9. Scoped projection tests cover the builder's projection/scope ordering; department bulk assignment preserves that scope. DeliveryPlus verifies its actual account/onboarding/department and API/database integrations separately against the exact sealed wheel.

TypeScript strict types, tests with unchanged 100% coverage, lint, formatting, build and packed boundaries passed. Hosts consume exact local review archives through an explicit cohort; canonical dependency declarations retain registry versions. New dependency releases and any required canonical lockfile generation follow their release order only after authorization. No package was pushed or published by this candidate work.

## Historical evidence

The [retained dated identity observations](history/identity-observations-through-2026-11-15.md), [2026-11-15 reconciliation](release-reconciliation-2026-11-15.md), [original candidate gates](release-candidate-2026-10-21.md) and [original artifact provenance](artifact-provenance.json) preserve their original context. They describe earlier artifacts and migration targets; they are not active Company/Profile implementation instructions for 0.6.0.

## Preserved npm 0.1.2 trusted-publishing migration

The trusted-publishing migration prepares patch `0.1.2` under immutable
GitHub tag `ts-v0.1.2`. Current release and authentication instructions are in
[RELEASING.md](../RELEASING.md); the migration uses GitHub Actions OIDC rather than
a permanent npm publishing token. Runtime exports and dependency ranges are
unchanged by this patch. Host adoption and Python releases remain independent.

The release workflow is the source of publication evidence. This documentation
follow-up does not reseal or republish an immutable package archive or move a tag.
