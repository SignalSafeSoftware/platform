# platform-react TypeScript

This guide documents the published TypeScript package. See [current publication evidence](https://github.com/SignalSafeSoftware/platform-react/blob/main/docs/release-0.3.2-provider-context.md); [release preparation](release-candidate-2026-10-21.md) retains its historical date.

Version 0.3.2 preserves strict TypeScript 7 compatibility and shares the host Bootstrap provider context in native Node and normal browser bundles. It supersedes 0.3.1 without changing public props, events or declarations. Controlled Company-free profile, password, member/invitation and department forms. Requires the TypeScript platform-core peer for profile values; never imports learning packages. Profile phone fields accept host slots.

Hosts own permissions, HTTP contracts, validation policy, navigation and persistence. React components accept controlled values, feedback and events; they do not fetch data. Form values (including empty numeric input strings) are UI state, not generated HTTP schemas.

Run root npm typecheck, tests and build, plus the workspace lint, format:check and pack:dry-run commands. Run scripts/check_npm_artifact.mjs and scripts/check_react_peers.mjs after building. The latter verifies strict packed consumers on React 18.3.1 and 19.3.1. Publishing requires an explicit release request.

The private `#bootstrap/*` package import map selects the shipped CJS components for native Node and ESM components for normal browser resolution. No host-specific provider or theme is needed. The packed peer gate checks native providers and an actual client-target production bundle executed in jsdom for both React cohorts; actual-browser acceptance is recorded separately.
