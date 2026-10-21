# platform-core TypeScript

This guide documents the current TypeScript candidate. See [current release gates](release-candidate-2026-10-21.md) for publication and adoption status.

Version 0.1.0 is the coordinated release approved on 2026-10-21. Framework-independent profile form values and invitation expiry logic. No dependency on learning-core or React.

Hosts own permissions, HTTP contracts, validation policy, navigation and persistence. React components accept controlled values, feedback and events; they do not fetch data. Form values (including empty numeric input strings) are UI state, not generated HTTP schemas.

Run root npm typecheck, tests and build, plus the workspace lint, format:check and publish:dry-run commands. Run scripts/check_npm_artifact.mjs after building. Publishing requires an explicit release request.
