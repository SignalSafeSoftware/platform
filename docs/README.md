# platform-react adoption

[Current state and planned customer-database migration](current-state-summary.md) is the current architecture/disposition summary. The usage and adoption descriptions below document the existing artifacts; 0.3.1 retains the Company-free presentation boundary. Legacy consumers may retain the explicitly compatible 0.1.2 archive until their migration completes.

Controlled Company-free profile, password, member/invitation and department forms. Requires the TypeScript platform-core peer for profile values; never imports learning packages. Profile phone fields accept host slots.

See [TypeScript documentation](../typescript/docs/README.md) and [releases](../RELEASING.md).

DeliveryPlus administration owns CompanyForm. Current workspace runtime consumers use MemberForm for invitation/member editing and DepartmentForm/DepartmentSelect for department controls. Its password screen imports the value type; current profile/password screens use host-owned AccountFormFields. Administration retains package component integration tests. Hosts supply form state, validation feedback, phone integration, submit/cancel actions, choices, permissions and transport. Password hashing and email sending remain outside presentation.

Current versions, registry evidence and open dependency limits: [2026-11-16 release](release-reconciliation-2026-11-16.md).
