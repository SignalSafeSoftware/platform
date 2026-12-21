# Changelog

## Python 0.6.0 / TypeScript 0.1.3 — prepared 2026-11-29

- Complete Person persistence and Person-backed department composition; retire the
  obsolete separate customer User/Profile services and repositories without aliases.
- Preserve independent staff User/signup-history contracts and all host authorization,
  locking, transactions, notification and assignment integration.
- Add direct TypeScript helpers for PostgreSQL-safe text, operation UUIDs and exact microsecond timestamps.
- Require SQL Philosophy >=0.4,<0.5 for Python 0.6.0; the earlier 0.3.6 compatibility cohort is no longer supported by this breaking release. Keep Python 3.12–3.15 and SQLAlchemy 2.1 qualification.

## Python 0.5.1 — prepared 2026-11-24

- Allow SQLPhilosophy 0.4 alongside the supported 0.3 series without changing domain models, services or serialized contracts.
- Verify SQLPhilosophy 0.3.6/SQLAlchemy 2.0.58 and SQLPhilosophy 0.4.0/SQLAlchemy 2.1.9 across all supported Python versions with strict typing and the existing 100% coverage requirement.
- Publication and host adoption remain separate verified steps.

## 0.1.2 — 2026-11-23

- Publish npm releases through GitHub Actions OIDC trusted publishing.
- Document the designated publisher, validation and token retirement process.

## TypeScript 0.1.1 / Python 0.4.1 — 2026-11-15 published maintenance release

- Combine compatible dependency updates with strict checks; retain unsupported major updates as open PRs.
- Replace registry-sensitive publication dry runs with package-content dry runs while preserving installed artifact and immutable release checks.
- Refresh current registry, verification and compatibility documentation; public source contracts are unchanged.

## Coordinated release — approved 2026-10-21

- Refresh README and release instructions against current source version authorities; preserve historical verification dates.
- Record first-publication, registry-lock and host-adoption gates separately.
- Patch Vitest and its coverage package to 4.1.12 after fresh advisory checks; preserve runtime dependencies and public APIs.
- Raise servicePhilosophy/SQLPhilosophy minima to the coordinated verified candidates and use the patched setuptools build baseline; no domain API changes.

## Python 0.4.0 (unpublished candidate)

- Remove Company ownership from portable default models, fields and local repository/service APIs.
- Preserve local relationships, lifecycle guards and host-owned transactions.
- Verify Company-free schema creation and clean isolated artifacts; host adoption remains gated.

## 0.1.0 — unpublished extraction

Initial domain operations extracted from existing host code; see docs/README.md for exact scope and remaining work.

### Continued unpublished candidate extraction

`platform_core.services.departments.DepartmentService` owns department create/update/delete/assignment orchestration through `DepartmentPort`. Scope checks and repository filters remain in the adapter; assignment preserves the caller's authorization checks. Writable fields, missing-insert failure and soft-delete idempotence match the original behavior.

`platform_core.services.signup.SignupService` owns active invitation reuse/replacement and owner signup ordering through `SignupPort`. Token entropy/lifetime, password hashing, locked token reads, mapped user/company/profile creation, clocks and flush are host hooks. The workflow always creates a fresh company; a matching company display name never grants ownership. The host owns commit and rollback. DeliveryPlus adapters expose overridable `_department_workflows()` and `_signup_workflows()` factories.

### Candidate tooling verification

Updated Vitest and its coverage package to 4.1.11 to remove inherited development-tool advisories; npm audit reports zero vulnerabilities in this candidate dependency graph. Strict checks, package tests and builds passed.

## Python 0.1.1 — unpublished candidate

Generic repository mechanics now inherit sqlPhilosophy 0.3.1; retain domain queries, scope overrides and caller-owned transactions. TypeScript remains 0.1.0.

### Consistent Python service layout

Service classes and their ports now live under `services/base.py` and domain modules in `services/`, alongside `repositories/`. Consumers, tests, documentation and isolated artifact checks use explicit defining-module imports. No legacy module aliases remain; behavior is unchanged.

Removed empty PlatformRepository and AsyncPlatformRepository wrappers. Hosts inherit the SDK bases directly; generic scope/locking coverage remains in sqlPhilosophy.

Extracted company invitation create/update and profile-edit orchestration into typed portable services, preserving scoped reads, field omission semantics and host-owned transactions.

## Python 0.1.2 — unpublished candidate

Moved substantial domain persistence and edit-service behavior out of DeliveryPlus. Host bindings preserve models, SQL predicates, serialization, clocks, state values and transactions. TypeScript is unchanged.

## Python 0.2.0 (unreleased)

- Own domain field contracts and ready-to-use models alongside repositories and services.
- Replace column bindings, mapped-ID callbacks, serialized view ports and per-operation service factories with direct repository composition.
- Preserve host tables, IDs, query ordering, error messages and caller-owned transactions.
- Reject mixed-session service composition; retain optional SDK factory objects without factory type parameters in domain APIs.
- Validate shipped models and persistence with disposable PostgreSQL tests.

### Explicit platform registry names

Rename the Python registry classes to `PlatformBase` and `PlatformContract`; update all imports without compatibility aliases. Table definitions and behavior are unchanged.

## Python 0.3.0 (unreleased)

- Keep escalation_course_id as an optional scalar reference in reusable company contracts; DeliveryPlus defines the course foreign key and relationship.
- Default models and inherited company contracts now work without any learning tables. Host schema, IDs and behavior remain unchanged.

### Remove unused speculative normalization

Retire unused normalize_identifier, normalize_display_name, require_password_hash and PlatformValidationError. Keep PlatformService and its live invitation-expiration policy and override points. Password hashing and input validation remain owned by their current host/domain workflows. Sync-only platform no longer requests async SDK extras. The local candidate remains unpublished.
