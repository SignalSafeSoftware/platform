# Platform extraction and release: 2026-11-29

`@signalsafe/platform-react@0.4.0` is the authorized release source; matching release workflows and verified registry archives establish availability. No deployment is included. Current package-owned implementations include account fields, explicit MemberForm sections/actions, department controls, server-table adapters, table column definitions, row actions, property/history panels, dialog/footer/form steps, layout types and focus/breadcrumb hooks. Public imports name the defining module directly. CSS files ship beside compiled modules and have explicit export entries; clean builds remove stale retired output.

The removed `/profiles` export and ProfileFormSection/PasswordFormSection presentation implementations were superseded by live controlled account fields. MemberForm no longer advertises the unsupported `edit-user` mode. There are no compatibility aliases. Profile value types remain in `@signalsafe/platform-core/profiles`; password value types remain in `@signalsafe/platform-react/passwords`. Staff User identity is a separate host concern; this does not remove staff authentication.

DeliveryPlus owns realm-specific validation, API transport, tenant/account scopes, permissions, draft state, submit/cancel/recovery policy, navigation and persistence. It binds MemberForm sections/actions explicitly instead of hiding implementation DOM with CSS. The package does not fetch an application endpoint or import host modules. NativePagedTable owns only its ephemeral table cache and server-page presentation; no partial-page local sorting or filtering is introduced. An explicit application context preserves each host's preference namespace.

## Initial local review

Verification used the candidate's actual sources and a normal isolated npm installation with the exact local data-table 0.1.9 archive. The 109 package tests passed with the existing per-file 100% statements, branches, functions and lines thresholds. Strict source types, lint, formatting, clean builds and packed export/CSS checks passed. Normal packed React 18.3.1 and 19.3.1 consumers passed strict declarations, interactive controls and an actual browser-target production bundle checking the shared Bootstrap provider context. The data-table owner separately qualified both runtimes, including React 19 with AG Grid 36.

## Historical prerelease constraint

Registry-only release CI cannot consume the unpublished data-table 0.1.9 dependency before that dependency is released. Published dependency declarations stay registry ranges. The canonical lockfile has not been fabricated with temporary file references or future registry integrity. The local review coordinator seals and verifies the complete candidate archive cohort; this is explicit review evidence, not a claim that registry-only installation already works. After an explicitly authorized dependency release, regenerate the canonical lockfile normally and rerun the same clean-install gates before releasing this package.

For explicit local review, the artifact and peer checker functions accept a second dependency artifact map, for example `{ "@signalsafe/data-table": "file:/absolute/path/to/verified-candidate.tgz" }`. The coordinator must verify the archive hash before invoking them. Each checker still creates a clean temporary consumer and runs normal npm installation with strict peer resolution; it does not force peers, patch node_modules or change host defaults. Host integration verification is recorded separately by DeliveryPlus.

## Current registry release verification

Data-table 0.1.9 is now published. Its registry archive was verified before regenerating the normal npm lock; no dependency artifact map, source alias, override, fabricated integrity or peer bypass is used for release checks. The supported Node floor is 24, matching data-table; the existing Node 22 CI job remains supplemental compatibility coverage. The normal-registry owner suite passes all 109 tests with the unchanged per-file 100% gates. Fresh installed-artifact and React 18/19 consumer gates, required PR/default-branch checks and registry readback remain release requirements.
