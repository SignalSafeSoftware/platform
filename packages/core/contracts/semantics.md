# Platform library contracts

Shared Python values use Unicode casefold for email/username and host-supplied length limits. Display names collapse whitespace; pre-hashed credentials are bounded without hashing. Hosts adapt domain errors and retain permission/lifecycle policy.
Invitation expiration at equality is expired; missing expiry fails closed. DeliveryPlus's legacy naive expirations are interpreted as UTC. TypeScript Date comparisons are presentation helpers; authoritative identity policy remains Python, especially sub-millisecond clocks and Unicode normalization.
Repositories require explicit nonempty criteria and projections. Hosts bind models and own filters, locks, transactions and error mapping. Overrides may strengthen scopes but must not bypass authorization. ProfileFormValues is a frontend form contract, not an HTTP or SQL model.

Python 0.4.0 defaults have no Company model or Company scope. Signup creates a local user
and profile with explicit host-approved ProfileArea values, including an explicitly empty
role set; it never grants an owner role implicitly. Hosts must not pass user-controlled role
requests directly. New profiles use kind=user; extracting legacy company_user values requires
a reviewed data transformation preserving areas/status and user/profile IDs.
