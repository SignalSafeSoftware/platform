# platform-core TypeScript

The 0.1.3 release keeps portable value contracts and helpers in their defining modules. Profile form values include empty numeric input strings as UI state; they are not HTTP schemas. Invitation expiry is a clock-driven value helper. `nativeText` validates PostgreSQL-compatible strings, `operationId` creates operation identities using secure randomness where available, and `timestampMicros` compares authored microsecond timestamps without losing precision to JavaScript Date milliseconds.

Hosts own permissions, HTTP contracts, validation policy, navigation and persistence. The package has no learning-core or React dependency. Direct public imports are `/profiles`, `/invitations`, `/nativeText`, `/operationId` and `/timestampMicros`; no re-export barrel is added.

Strict types, lint, formatting, unchanged per-file 100% coverage, build and packed artifact checks are required. Publishing requires an explicit release request; local candidate verification does not publish or repin hosts.
