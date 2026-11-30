# Current npm release: @signalsafe/platform-react 0.3.3

The trusted-publishing migration prepares patch `0.3.3` under immutable
GitHub tag `ts-v0.3.3`. Current release and authentication instructions are in
[RELEASING.md](../RELEASING.md); the migration uses GitHub Actions OIDC rather than
a permanent npm publishing token. Runtime exports and dependency ranges are
unchanged by this patch. Host adoption and Python releases remain independent.

The release workflow is the source of publication evidence. This documentation
follow-up does not reseal or republish an immutable package archive or move a tag.

## Historical release and state record

The previous snapshot below is retained for context; its version and publication
status statements apply to that earlier snapshot.

### platform-react current state and identity boundary

## Version 0.4.0 — release authorized 2026-11-29

Version 0.4.0 replaces superseded profile/password sections with AccountFormFields, gives MemberForm explicit sections/actions, and owns generic presentation primitives formerly duplicated in DeliveryPlus. Value-only password/profile contracts remain at their defining owners. It requires the locally qualified data-table 0.1.9 release for React 19. See the root README for explicit public imports and retirement boundaries; no forwarding aliases are introduced. Publication was authorized on 2026-11-29; matching release workflows and verified registry archives establish availability. No deployment is included.

The dated release/adoption evidence below is historical.

## TypeScript 0.3.2 — 2026-11-16

Version 0.3.2 preserves strict TypeScript 7 controlled-form compatibility while sharing Bootstrap provider context with the host. A private package import map resolves shipped CJS components in native Node and shipped ESM components in normal browser bundles. Local default normalization supports the corresponding declared/runtime shapes. The four form implementations, public declarations and peer ranges remain unchanged.

The 0.3.1 release is superseded: its unconditional CJS component imports fixed the strict form dependency graph but separated browser ThemeProvider context from the normal ESM host. A clean production browser control demonstrated the lost custom prefixes with no host aliases. The package-owned conditional resolution corrects that defect; DeliveryPlus's separate pre-existing barrel-file alias also required a package-directory correction.

The development compiler remains TypeScript 7.0.2 with strict NodeNext checks and `skipLibCheck: false`. Native installed-artifact and packed React 18/19 checks remain required. The packed gate now also checks native providers and a normal client-target production bundle's shared context across all forms. See [release and compatibility evidence](release-0.3.2-provider-context.md). The 0.3.0 and 0.3.1 archives/tags remain immutable.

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
