# Platform React documentation

Current completion checks and coverage ownership are described in
[package completion verification](quality-verification.md).

The current 0.4.0 release source is documented in [public API and retirement boundaries](../README.md), [composition](../typescript/docs/README.md) and [verification with release-order limits](domain-extraction-2026-11-29.md).

Controlled account, member/invitation and department fields compose generic presentation primitives. Hosts own validation state, transport, permissions, submit/cancel/recovery policy and persistence. This package has no platform-core or learning dependency. Value-only profile form contracts remain in platform-core for hosts that use them.

DeliveryPlus administration owns CompanyForm. Its current account screens use the package-owned AccountFormFields directly. Workspace member/invitation flows use explicit MemberForm sections/actions, and department controls remain shared. Generic host presentation imports its defining platform subpath; routing, tenant application shell and domain workflows remain host-owned.

Historical receipts are retained for their original immutable versions: [0.3.2 shared provider context](release-0.3.2-provider-context.md), [prior reconciliation](release-reconciliation-2026-11-16.md), and [original artifact provenance](artifact-provenance.json). Matching release workflows and anonymously verified registry archives establish current availability. [Current state](current-state-summary.md) marks older architecture sections as historical. Release operations follow [RELEASING.md](../RELEASING.md) only after explicit authorization.
