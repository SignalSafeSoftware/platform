# platform-react TypeScript

This guide documents the published TypeScript package. See [current publication evidence](https://github.com/SignalSafeSoftware/platform-react/blob/main/docs/release-reconciliation-2026-11-16.md); [release preparation](release-candidate-2026-10-21.md) retains its historical date.

Version 0.3.1 adds strict TypeScript 7 compatibility to the React 18/19 controlled forms without changing their public props, events or declarations. Controlled Company-free profile, password, member/invitation and department forms. Requires the TypeScript platform-core peer for profile values; never imports learning packages. Profile phone fields accept host slots.

Hosts own permissions, HTTP contracts, validation policy, navigation and persistence. React components accept controlled values, feedback and events; they do not fetch data. Form values (including empty numeric input strings) are UI state, not generated HTTP schemas.

Run root npm typecheck, tests and build, plus the workspace lint, format:check and pack:dry-run commands. Run scripts/check_npm_artifact.mjs and scripts/check_react_peers.mjs after building. The latter verifies strict packed consumers on React 18.3.1 and 19.3.1. Publishing requires an explicit release request.
