# Current npm release: @signalsafe/platform-core 0.1.2

The trusted-publishing migration prepares patch `0.1.2` under immutable
GitHub tag `ts-v0.1.2`. Current release and authentication instructions are in
[RELEASING.md](../RELEASING.md); the migration uses GitHub Actions OIDC rather than
a permanent npm publishing token. Runtime exports and dependency ranges are
unchanged by this patch. Host adoption and Python releases remain independent.

The release workflow is the source of publication evidence. This documentation
follow-up does not reseal or republish an immutable package archive or move a tag.

## Historical release and state record

The previous snapshot below is retained for context; its version and publication
status statements apply to that earlier snapshot.

### platform-core current state and planned identity boundary

## Published release checkpoint — 2026-11-15

`@signalsafe/platform-core@0.1.1` is public on npm and `signalsafe-platform-core@0.4.1` is public on PyPI. The immutable [`ts-v0.1.1`](https://github.com/SignalSafeSoftware/platform-core/tree/ts-v0.1.1) and [`py-v0.4.1`](https://github.com/SignalSafeSoftware/platform-core/tree/py-v0.4.1) tags identify reviewed source `34e8b4ad6917e7b4efffe7a820ec1b2d0465a851`. The existing [npm publisher](https://github.com/SignalSafeSoftware/platform-core/actions/runs/43798486711) and [PyPI publisher](https://github.com/SignalSafeSoftware/platform-core/actions/runs/43798490464) passed their required checks.

The downloaded public npm archive has SHA-256 `2eca7dd4a573f85b866e272d89d8884964426d6f6b797086b1acdddcc444638a`; all 9 members match the reviewed source pack. The public Python wheel has SHA-256 `7583361fa22b8163a43b629edef30480c3988526407f10f0e821c8535479cae1`; all 19 runtime members match the tagged source. These are publication receipts; the older extraction and preparation notes below retain their historical dates.

The normal canonical checkout now uses committed-lock npm and UV installations. All 15 owning local checks passed: strict TypeScript types, lint, formatting, tests, build and packed-artifact validation; Python Ruff, formatting, strict mypy, all 21 tests with zero skips against disposable PostgreSQL 17, build and installed-wheel validation. Original ignored environments and outputs were inventoried and preserved before replacement; source, locks, file modes, index and release refs stayed unchanged. The temporary databases and credential files were removed. Host adoption and application deployment remain separate checks.

## Historical reconciliation checkpoint — 2026-11-15 (before publication)

TypeScript 0.1.1 and Python 0.4.1 are maintenance candidates. The prior npm 0.1.0 and PyPI 0.4.0 versions are publicly available. Public source contracts remain unchanged; compatible dependency PRs are combined with strict checks. See [current release evidence and limits](release-reconciliation-2026-11-15.md). Historical sections below retain their original verification dates and are not current publication or host-adoption claims.

## Release preparation — 2026-10-21

Python 0.4.0 is the Company-free native candidate; TypeScript 0.1.0 is independently versioned. DeliveryPlus legacy defaults remain on Python 0.3.0. Current owner builds match the runtime bytes installed in DeliveryPlus. Documentation, tooling and dependency metadata updates do not imply registry publication or production cutover. See [the release gates](release-candidate-2026-10-21.md).

## Historical architecture and adoption notes

The dated observations below retain their original evidence context. They are not current release or migration acceptance results.

## Company-free source candidate (2026-10-15)

Python 0.4.0 now removes Company models/fields and Company-scoping APIs. Its local
repository/service defaults pass disposable PostgreSQL checks, strict typing and isolated
wheel validation. TypeScript remains 0.1.0. These are local unpublished candidate changes;
DeliveryPlus's legacy runtime remains on Python 0.3.0. Do not install the new candidate
into a shared-database host before tenant-bound authentication/session adoption. See
[updated Python usage](../python/docs/README.md).

## Prior artifact/adoption checkpoint

The source inventory below records the earlier Company-scoped release checkpoint. It is
historical context, not the current 0.4.0 source API.

Reviewed 2026-10-15 against the canonical package source and DeliveryPlus dependency manifests. This is a documentation snapshot. The company-free customer model below is **planned breaking work**, not the behavior of the current artifacts. No package version, export, schema or runtime code changes are part of this update.

## Current implemented contract

| Artifact                               | Package manifest                   | DeliveryPlus adoption observed                                                                                                            |
| -------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Python `signalsafe-platform-core`      | `python/pyproject.toml`: `0.3.0`   | Root `pyproject.toml` pins the bundled `signalsafe_platform_core-0.3.0-py3-none-any.whl`; `libs/phobos/pyproject.toml` requires `==0.3.0` |
| TypeScript `@signalsafe/platform-core` | `typescript/package.json`: `0.1.0` | `frontend/package.json` pins `signalsafe-platform-core-0.1.0.tgz`                                                                         |

These are source versions and local host pins, not evidence of publication or deployment. Python and TypeScript release independently. Python depends on servicePhilosophy, sqlPhilosophy and SQLAlchemy; TypeScript depends on neither React nor learning-core.

Python currently owns abstract field contracts, default mapped models, typed repositories and services for Company, User, Profile, Department and SignupInvitation. `PlatformBase` owns the standalone registry. Hosts inherit contracts on their own registry, add application relationships, authorize actions, serialize HTTP, configure providers, coordinate migrations and own transaction commits/rollback. Services compose repositories sharing one session and return models or explicit domain results.

The current identity model is company-coupled:

- `models/contracts.py`: `ProfileModel.company_id` and `DepartmentModel.company_id` are required foreign keys to `management_company`; profiles also retain genuine user, department and deletion-actor references. `CompanyModel` contains business/contact fields and `escalation_course_id`.
- `models/defaults.py`: Company is in the portable default registry, with profile/department collections and reciprocal `company` relationships. User/profile and department/profile relationships are separate identity relationships.
- `SignupService` takes invitation, user, company and profile repositories plus password-hash, clock and token providers. `complete_signup(..., company_name=...)` creates a Company and owner profile and returns the Company with the user ID and invitation. Invitation locking, expiry, username checks, completion recording and caller-owned rollback are current behavior.
- `ProfileArea` owns established role values (`owner`, `auditor`, `content_editor`, `manager`, `employee`, `agent`); profile status, invitation status and the persisted `company_user` kind are existing data contracts.
- TypeScript exports only `./profiles` (`ProfileFormValues`: username, email, names, phone) and `./invitations` (expiry logic). Neither includes a company selector, host routing or HTTP schemas.

## Planned breaking change

The DeliveryPlus customer-subdomain feature (`DeliveryPlus/docs/features/customer-subdomains.md` in the host repository) specifies one customer database per tenant. Customer workspace and portable identity logic will have no Company entity, Company relationship or `company_id` scoping. Company business records, host registry and company entitlement grants belong to DeliveryPlus administration only. Move existing Company management and company-provisioning orchestration into administration-owned modules before removing their portable implementations; this is relocation with preserved data and behavior, not deletion of the administration capability.

Remove `CompanyModel`, the default Company mapping, Company repository/service and company-creating signup workflow from portable platform-core. Remove company columns/relationships from customer Profile and Department mappings and simplify company-specific service/repository contracts. Do not leave Company in the default registry, add compatibility aliases, replace it with a generic Tenant ORM entity, or introduce speculative packages, ports or factories. New public API names and release versions must be chosen with the implementation and consumer migration.

The host may retain an opaque immutable tenant ID in a trusted request context, JWT claims and queued-job metadata to bind the selected database and actor. It is security context, not a profile-to-Company relationship, a customer request selector, or a new portable package dependency. Subdomain resolution, JWT validation, database selection and administration provisioning remain host responsibilities.

## Concrete migration inventory

| Current surface                                                                                                                                                                                                                                                          | Required disposition during implementation                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `repositories/companies.py`, `services/companies.py`, Company contracts/defaults                                                                                                                                                                                         | Relocate Company business CRUD to DeliveryPlus administration; remove it from portable exports/registry after all consumers migrate.                                                                                                                                                                                                                                                 |
| `services/signup.py`: Company type parameter/repository, `company_name`, company creation, Company return value; `ProfileRepository.create_owner_profile` / `create_company_user`                                                                                        | Separate administration customer provisioning from account/invitation completion. Remove portable Company coupling while preserving secure token consumption, password hashing, owner role assignment and atomic rollback.                                                                                                                                                           |
| `repositories/profiles.py`: `user_has_company_profile`, `list_active_ids_in_company`, `list_id_company_rows_for_user`, `get_id_for_user_company`, `get_active_for_user_company`, `profile_ids_for_company_user`, `list_company_ids_for_user`, `count_active_for_company` | Replace company membership traversal with identity queries within the already selected customer database. Preserve active/deleted filtering, profile ownership and role policy. Inventory persisted kind values before a migration; do not silently rename them.                                                                                                                     |
| Profile invitation create/update/read/count/email checks; `clear_department`, `update_area`, `assign_department`, `get_company_user_entity`; `ProfileService`, `InvitationService`                                                                                       | Remove `company_id` parameters, predicates and projections together. Preserve profile identity checks, invitation expiry/status, writable-field allowlists, department validity, deletion actor and role validation.                                                                                                                                                                 |
| `DepartmentRepository`: company count/name/ID/belonging/create/lookup methods; every `DepartmentService` operation                                                                                                                                                       | Remove company ownership checks and inputs; preserve department identity, soft deletion, name/external ID, and profile-to-department relations.                                                                                                                                                                                                                                      |
| `CompanyModel.escalation_course_id` and host-added course foreign key                                                                                                                                                                                                    | Put genuine customer workspace configuration in the planned host-owned `WorkspaceSettings` singleton with its local course reference, removing the current host Company → escalation Course → Company dependency cycle. No Company FK or singleton-to-Company relationship. Decide business/contact field destinations explicitly rather than copying a Company model into settings. |

Keep User, Profile, Department, role/area, user/profile, profile/department and audit-actor relationships where they describe genuine domain data. Required IDs, nullability, strict types and existing validation must remain explicit; removing company predicates does not authorize dropping ownership or permission checks.

DeliveryPlus integration sites to update together include `libs/phobos/phobos/models/management.py`, management repository subclasses, `services/account/signup.py`, `services/management/{companies,workspace,permissions}.py`, repository-factory composition, workspace account/management routers and generated HTTP contracts. `backend/workspace/api/permissions.py` currently resolves a company-associated profile; it must resolve an authorized profile in the trusted customer database while preserving staff/customer separation and all role checks. Customer Company editing becomes workspace settings; administration Company management remains available.

Frontend host work includes `CompanyContext`/`CompanyProvider`, URL synchronization, selected-company state, `NoCompanyPage`, `CompanyRequiredErrorBoundary`, `utils/company.ts`, navigation and membership-shaped current-user data. These are DeliveryPlus adapters, not functionality to move into this package. Existing `backend/workspace/config/settings.py.WorkspaceSettings` is a runtime configuration class; the planned persisted workspace singleton is a separate feature decision, not an implemented model.

Before breaking the package contract, inventory other project consumers and installed artifacts. AdventureStories' absence of platform adoption does not establish PhoneMe's status. Preserve historical release/adoption evidence. Future implementation requires package checks, independent persistence/auth review, disposable-database migration and rollback verification, host API generation/drift checks, artifact validation and actual host integration.

See the ecosystem adoption summary (`DeliveryPlus/docs/ai/ecosystem-package-summary.md` in the host repository), [Python usage](../python/docs/README.md) and [TypeScript usage](../typescript/docs/README.md). Existing usage describes the current company-scoped contract until a coordinated breaking migration replaces it.
