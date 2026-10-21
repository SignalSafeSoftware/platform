# platform-react TypeScript

This guide documents the current TypeScript candidate. See [current release gates](release-candidate-2026-10-21.md) for publication and adoption status.

Version 0.2.5 is the coordinated release approved on 2026-10-21. Controlled Company-free profile, password, member/invitation and department forms. Requires the TypeScript platform-core peer for profile values; never imports learning packages. Profile phone fields accept host slots.

Hosts own permissions, HTTP contracts, validation policy, navigation and persistence. React components accept controlled values, feedback and events; they do not fetch data. Form values (including empty numeric input strings) are UI state, not generated HTTP schemas.

Run root npm typecheck, tests and build, plus the workspace lint, format:check and publish:dry-run commands. Run scripts/check_npm_artifact.mjs after building. Publishing requires an explicit release request.
