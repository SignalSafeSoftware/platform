# platform-react 0.3.1 — 2026-11-16

Historical release: superseded by [0.3.2](release-0.3.2-provider-context.md). A normal browser consumer exposed a shared ThemeProvider context regression from unconditional CJS imports; 0.3.2 corrects it in the owning package. The immutable 0.3.1 archive and tag remain retained.

`@signalsafe/platform-react@0.3.1` packages the strict TypeScript 7 controlled-form repair from [PR #3](https://github.com/SignalSafeSoftware/platform-react/pull/3). Release tags use the established immutable [`ts-v0.3.1`](https://github.com/SignalSafeSoftware/platform-react/tree/ts-v0.3.1) target and gated npm publisher. The [registry metadata](https://registry.npmjs.org/@signalsafe/platform-react/0.3.1) identifies the published archive and integrity; consumers must adopt that archive only after publication and member-by-member provenance verification.

The four forms import the shipped Alert, Button, Card and Form component files with cast-free default normalization. Unused Bootstrap Navbar/Tabs declarations no longer enter the form dependency graph. Strict NodeNext checking and `skipLibCheck: false` remain enabled. The four public declaration files, component identity, callbacks, props and React/Bootstrap/core peer ranges are unchanged. Bootstrap's unrelated full-barrel declaration conflicts remain an upstream limit.

The development compiler and normal npm lock pin TypeScript 7.0.2. This does not require upgrading a host compiler: the package ships compiled JavaScript and unchanged declarations. The existing CI requires Node 22/24 types, lint, format, 11 component tests, build, pack, native clean installed-artifact imports and packed React 18.3.1/19.3.1 strict/UI consumers. The repaired source also passed Vite 8.3.8 production builds and 50 Chromium checks across those two React cohorts before release preparation.

## Consumer and deployment scope

The maintained manifest/import inventory identifies the shared DeliveryPlus frontend install as the affected consumer. Workspace uses MemberForm, DepartmentForm and DepartmentSelect at runtime; its password screen imports the value type. Current profile/password screens use host-owned AccountFormFields, and administration retains package component integration tests. Both applications are rebuilt together by their existing frontend target. PhoneMe, Adventure Stories and the other maintained ecosystem package manifests do not depend on this package; their simulator and TreeSpec releases are unchanged. RuleAtlas remains excluded. Hosts continue to own state, validation, transport, permissions and persistence.

DeliveryPlus adopts an exact registry pin and a normally generated Yarn lock, preserves all pre-existing local work, and verifies the real installed archive before rebuilding its existing local frontend target. Deployment and running-host verification are separate from package publication. Keep profile, password, invitation/member and department control checks in both actual hosts where applicable; use isolated fixtures and restore temporary data with audit semantics. Do not send external notifications or change real credentials merely to test a form.

The [0.3.0 reconciliation](release-reconciliation-2026-11-15.md) remains historical evidence; neither its archive nor its immutable tag is replaced.
