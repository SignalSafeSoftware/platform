# Changelog

## 0.5.0-beta.0

- Declare the AG Grid peers required by Data Table. Install matching versions of `ag-grid-community` and `ag-grid-react` from the [supported ranges](typescript/package.json).

## 0.4.3 — 2026-12-18

- Coalesce table resize measurements on the next animation frame and cancel pending work on unmount.
- Update the minimum Data Table, React Query and React Bootstrap versions listed in the [release notes](typescript/docs/release-preparation.md).

## 0.4.2 — 2026-12-03

- Stabilize dialog contexts and focus restoration, and use native fieldset groups with the existing shared styles.
- Simplify table/property rendering without changing controlled values or callbacks.
- Fail tests on unexpected console output, replace deprecated renderer tooling, update jsdom, and bound CI jobs.

## TypeScript 0.4.0 — authorized breaking release (2026-11-29)

- Add AccountFormFields, explicit MemberForm sections/action slots and defining presentation modules for tables, dialogs, form steps, focus and breadcrumbs. Hosts retain state, transport, authorization and persistence.
- Retire `/profiles`, ProfileFormSection, PasswordFormSection and unused edit-user mode without aliases; preserve value-only password contracts at `/passwords` and profile values in platform-core.
- Require the qualified data-table 0.1.9 candidate for React 19; platform-core is no longer a package peer. Preserve strict React 18/19, Bootstrap context and 100% per-file coverage gates.
- Publication requires registry dependencies and normal lock regeneration. See [current npm release preparation](typescript/docs/release-preparation.md). Matching CI and registry archive receipts establish the authorized release.

## 0.3.3 — 2026-11-23

- Publish npm releases through GitHub Actions OIDC trusted publishing.
- Document the designated publisher, validation and token retirement process.

## TypeScript 0.3.2 — 2026-11-16

- Preserve the host Bootstrap ThemeProvider context with package-owned conditional component imports: native Node uses the shipped CJS build; normal browser bundles use the shipped ESM build.
- Retain one authored implementation, strict TypeScript 7 checks, existing peers and public declarations.
- Extend the existing packed React 18/19 gate with native provider checks and a normal client-target production bundle covering every form, Card, Alert, Button and department selector.
- Supersede 0.3.1, whose unconditional CJS component imports split browser provider context. Its published archive and tag remain immutable.

## TypeScript 0.3.1 — 2026-11-16

- Pin the development compiler and normal npm lock to TypeScript 7.0.2.
- Load only the four Bootstrap components used by the controlled forms through their published component files, normalizing their declared and native CommonJS default exports without casts or wrappers.
- Retain strict NodeNext checks, including `skipLibCheck: false`, native installed-artifact imports and packed React 18.3.1/19.3.1 consumer checks on Node 22/24.
- Preserve component identity, props, behavior, peer ranges and host ownership. The immutable 0.3.0 release remains unchanged. Unrelated upstream Navbar/Tabs declarations are not repaired by this change.

## TypeScript 0.3.0 — 2026-11-15 published React compatibility release

- Published through immutable `ts-v0.3.0` after Node 22/24 CI; actual npm archive verification matched all 13 reviewed members.
- Support coherent React 18.3.1 and 19.3.1 consumers; align development runtime, DOM, renderer and their types.
- Add strict packed-consumer types and real UI checks for both peer families to the Node 22/24 CI matrix.
- Retain the existing artifact inventory and immutable-tag publication gates. No production component behavior changes.

## TypeScript 0.2.6 — 2026-11-15 maintenance candidate

- Combine compatible dependency updates with strict checks; retain unsupported major updates as open PRs.
- Replace registry-sensitive publication dry runs with package-content dry runs while preserving installed artifact and immutable release checks.
- Refresh current registry, verification and compatibility documentation; public source contracts are unchanged.

# 0.2.5 — release approved 2026-10-21

## Coordinated release — approved 2026-10-21

- Refresh README and release instructions against current source version authorities; preserve historical verification dates.
- Record first-publication, registry-lock and host-adoption gates separately.
- Patch Vitest and its coverage package to 4.1.12 after fresh advisory checks; preserve runtime dependencies and public APIs.
- Preserve existing controlled presentation exports and independent peer boundaries; no runtime API changes.

- Share DepartmentSelect, retaining opaque string and legacy numeric identities.
- Allow hosts to opt invitation forms into title/department editing and supply the department integration field.

# 0.2.4 (unpublished)

- Associate DepartmentForm labels with unique controls and wrap its actions on narrow screens.

# Changelog

## 0.1.0 — unpublished extraction

Initial domain operations extracted from existing host code; see docs/README.md for exact scope and remaining work.

## 0.1.1 — unpublished candidate

The 0.1.1 candidate exports controlled forms from `/profiles`, `/passwords`, `/members`, `/companies` and `/departments`. Projects supply state, feedback, submit/cancel callbacks, status/area/country choices and the company phone-field slot. Password hashing, HTTP calls, permission checks and routing are not owned by presentation. DeliveryPlus user and invitation pages share MemberForm; its mode preserves identity read-only behavior and field availability.

### Candidate tooling verification

Updated Vitest and its coverage package to 4.1.11 to remove inherited development-tool advisories; npm audit reports zero vulnerabilities in this candidate dependency graph. Strict checks, package tests and builds passed.

## 0.1.2 (unreleased)

- Add an optional host phone-field slot to the shared profile form, preserving default fields and feedback.
- DeliveryPlus administration and workspace now share company, profile and password forms while retaining their transport, validation, phone provider and navigation adapters.

## 0.2.0 — unpublished Company-free candidate

- Remove the Company form, its types and `/companies` export. DeliveryPlus administration owns this business UI.
- Preserve profile/password/member/department contracts. Legacy consumers retain their explicit 0.1.2 archive until migration; no compatibility alias is added.

## 0.2.1 — unpublished candidate

- Associate password labels with unique controls and declare current/new-password autofill intent.
- Disable credential inputs while their host owns a pending change. Controlled bindings and four Company-free exports remain unchanged.

## 0.2.2 (unpublished)

- Associate all default profile labels with unique controls and disable inputs while saving.
- Retain host form/navigation/phone slots and Company-free exports.

## 0.2.3 (unpublished)

- Associate member/invitation controls and role checkboxes with unique accessible labels.
- Disable member controls while saving and wrap shared member/profile actions on narrow screens.
- Retain host permissions, transactions and Company-free portable exports.

- Repair npm peer-range syntax (space-separated comparisons instead of rejected comma syntax), preserving the same supported peer versions.
