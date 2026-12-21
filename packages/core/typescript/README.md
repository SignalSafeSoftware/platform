# platform-core TypeScript

The 0.1.3 release supplies framework-independent profile form values, invitation expiry, native text validation, operation identifiers and exact microsecond timestamp comparison. Use the direct owning exports `/profiles`, `/invitations`, `/nativeText`, `/operationId` and `/timestampMicros`.

Hosts own state, transport, permissions, persistence and product validation policy. This package depends on neither React nor learning-core. See [usage and boundaries](docs/README.md). No publication or host adoption is implied.
