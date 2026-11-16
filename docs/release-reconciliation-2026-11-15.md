# Release reconciliation — 2026-11-15

This maintenance candidate is `@signalsafe/platform-react@0.2.6`.

An anonymous current npm lookup verified the prior `0.2.5` release. Earlier October candidate reports are historical. These notes do not claim that the new candidate has been published or adopted by any host.

## Combined dependency decisions

Included original pull requests: #1, #2, #4. Their head ancestry is retained in the consolidation branch; publication still requires successful trusted CI.

Vitest and its coverage provider use matching 5.0.5 versions. Package-content dry runs use `npm pack --dry-run --ignore-scripts`, which does not reject an already-published version as `npm publish --dry-run` now does. The installed artifact check and actual immutable tag/version publication workflow remain required.

Open PR #3: TypeScript 7 exposes incompatible unused React Bootstrap 2.10.10 Navbar/Tabs declarations with strict library checking. Public ESM declaring-module alternatives also fail upstream typing or native resolution; strict checking remains enabled.

Open PR #5: The isolated renderer/type upgrade to React 19 does not align the React 18 runtime, DOM and public peer contract. Keep this PR open until a complete supported peer migration is verified.

## Verification and compatibility

Strict source types, lint, formatting, tests, build, pack dry-run and package artifact checks remain enabled. React packages retain the tested React 18 peers; no unsupported React 19 range is declared. No public production source was changed in this reconciliation.

## Release and host boundaries

Use the existing trusted tag workflow after independent review and combined CI. Do not publish from a developer machine, move an existing tag, force dependency resolution or weaken strictness. Existing package ownership, host authorization and persistence remain unchanged. Current host adoption is a separate verified step; older artifact provenance files retain their recorded hashes.
