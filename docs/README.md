# platform-react adoption

[Current state and planned customer-database migration](current-state-summary.md) is the current architecture/disposition summary. The usage and adoption descriptions below document the existing artifacts; Company presentation is removed from the 0.2.0 source candidate. Legacy consumers may retain the explicitly compatible 0.1.2 archive until their migration completes.

Controlled Company-free profile, password, member/invitation and department forms. Requires the TypeScript platform-core peer for profile values; never imports learning packages. Profile phone fields accept host slots.

See [TypeScript documentation](../typescript/docs/README.md) and [releases](../RELEASING.md).

DeliveryPlus administration owns CompanyForm. Administration and workspace retain shared profile and password forms. Workspace user/invitation pages share MemberForm and department editing uses DepartmentForm. Hosts supply form state, validation feedback, phone integration, submit/cancel actions, choices, permissions and transport. Password hashing and email sending remain outside presentation.

Current versions, registry evidence and open dependency limits: [2026-11-15 reconciliation](release-reconciliation-2026-11-15.md).
