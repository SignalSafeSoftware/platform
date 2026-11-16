# platform-react current state and identity boundary

## TypeScript 0.3.1 — 2026-11-16

The development compiler is pinned to TypeScript 7.0.2. The four controlled forms import only Alert, Button, Card and Form from the published `react-bootstrap/cjs/<Component>.js` files targeted by Bootstrap's component entrypoints. Local default-export normalization preserves the same runtime components under native Node ESM and bundler interop. No compiler flags, casts, ambient declarations, dependency overrides or component contracts change.

The full Bootstrap barrel also loads unused Navbar/Tabs declarations that fail TypeScript 7's inherited-property checks. Those upstream declarations remain incompatible; this change checks the actual form dependency graph with `strict` and `skipLibCheck: false`. The owning gates retain clean installed native imports and strict packed React 18.3.1/19.3.1 consumers on Node 22/24. See the [dependency diagnosis](release-reconciliation-2026-11-15.md#dependency-decisions).

Version 0.3.1 packages this repair through immutable `ts-v0.3.1` and the existing gated publisher. See [release and host adoption](release-reconciliation-2026-11-16.md). The 0.3.0 archive and tag remain immutable; the historical checkpoint below describes their original verification.

## Published checkpoint — 2026-11-15

`@signalsafe/platform-react@0.3.0` is published. Immutable [`ts-v0.3.0`](https://github.com/SignalSafeSoftware/platform-react/tree/ts-v0.3.0) identifies source `7e46e0a9e4c912ecdae6c09622b688ef240d8647`; its [Node 22/24 checks and publisher](https://github.com/SignalSafeSoftware/platform-react/actions/runs/43804434062) succeeded. The actual npm archive matched all 13 members of the reviewed pack, including the runtime and declarations. See [registry identity and compatibility evidence](release-reconciliation-2026-11-15.md).

The canonical owning checkout passed a fresh committed-lock `npm ci --ignore-scripts` on Node 24.16.0/npm 11.21.2, audit with zero vulnerabilities, strict types, lint, formatting, 11 component tests, build, pack dry-run, installed-artifact checks and normal strict React 18.3.1/19.3.1 consumer types and UI checks. Original ignored environments and artifacts were preserved before regeneration; authored source, locks and index remained unchanged. Application deployment is verified separately from package publication.

Historical sections below retain their original dates and are not current publication or adoption claims. This documentation follow-up does not change or republish the immutable archive.

## Release preparation — 2026-10-21

TypeScript 0.2.5 provides Company-free controlled forms, accessible controls and the shared department selector. Host state, validation, permissions and transport remain external. Current owner builds match the runtime bytes installed in DeliveryPlus. Documentation, tooling and dependency metadata updates do not imply registry publication or production cutover. See [the release gates](release-candidate-2026-10-21.md).

## Historical architecture and adoption notes

The dated observations below retain their original evidence context. They are not current release or migration acceptance results.

Verified 2026-10-16 against canonical source and local DeliveryPlus adoption. No release was
published and no database cutover is implied by these package changes.

The unpublished 0.2.5 source candidate and DeliveryPlus's local archive pin are Company-free.
CompanyForm, its types and `/companies` export belong solely to DeliveryPlus administration.
Portable exports are `/profiles`, `/passwords`, `/members` and `/departments`; genuine local
identity, role/status and department controls remain. No Tenant form or compatibility alias
replaces Company presentation. There is no Python implementation in this UI package.

DeliveryPlus retired its workspace Company editor, router/navigation and unused mutation
callers before adopting 0.2.0. Administration imports its own CompanyForm. Historical 0.1.x
archives and pre-change bytes remain recoverable; other legacy Company-dependent APIs and
application flows still require their own migration before full cutover.

Hosts own form state, validation, authorization, persistence, phone providers and navigation.
The package does not resolve hostnames, tokens, credentials, databases or Company membership.
Types/lint/format/eight component tests/build/packed installed exports/dry-run pass. DeliveryPlus
also verifies archive bytes and Company form ownership in CI, with five negative/positive policy
tests, affected host tests and both production builds. PhoneMe and AdventureStories frontend
source/manifests have no platform-react/CompanyForm import; their dependencies were not changed.

The 0.2.1 password section adds unique accessible labels, password autocomplete and disabled
inputs while saving. DeliveryPlus customer security reuses it with generated transport validation
and tenant-bound session revocation. The host retains password policy and persistence ownership.

The 0.2.2 profile section adds unique default label/control IDs and disabled saving controls.
DeliveryPlus tenant-local self-profile editing reuses it with optimistic conflict protection,
retained user/profile IDs and generated transport validation.

The 0.2.3 member/invitation form adds unique control/role labels and disabled saving controls.
Member/profile action groups wrap on narrow screens. DeliveryPlus tenant-local invitation
management reuses this form with exact string identities, retained profiles, generated contracts
and audited capability rotation.
