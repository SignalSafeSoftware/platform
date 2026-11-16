# platform-react current state and identity boundary

## Reconciliation checkpoint — 2026-11-15

TypeScript 0.2.6 is the maintenance candidate. The prior npm 0.2.5 version is publicly available. Public source contracts remain unchanged; compatible dependency PRs are combined with strict checks. See [current release evidence and limits](release-reconciliation-2026-11-15.md). Historical sections below retain their original verification dates and are not current publication or host-adoption claims.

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
