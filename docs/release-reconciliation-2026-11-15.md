# Release reconciliation — 2026-11-15

This maintenance candidate is `@signalsafe/platform-core@0.1.1` and Python `0.4.1`.

An anonymous current npm lookup verified the prior `0.1.0` release; PyPI verified Python `0.4.0`. Earlier October candidate reports are historical. These notes do not claim that the new candidate has been published or adopted by any host.

## Combined dependency decisions

Included original pull requests: #1, #3, #4, #7, #8, #10, #13, #14, #16, #17, #18. Their head ancestry is retained in the consolidation branch; publication still requires successful trusted CI.

Vitest and its coverage provider use matching 5.0.5 versions. Package-content dry runs use `npm pack --dry-run --ignore-scripts`, which does not reject an already-published version as `npm publish --dry-run` now does. The installed artifact check and actual immutable tag/version publication workflow remain required.

## Verification and compatibility

Strict source types, lint, formatting, tests, build, pack dry-run and package artifact checks remain enabled. React packages retain the tested React 18 peers; no unsupported React 19 range is declared. No public production source was changed in this reconciliation.

The combined Python branch passed frozen UV installation, Ruff and format checking, strict mypy, all 21 tests with zero skips on an isolated PostgreSQL 17 database, wheel/sdist building, and isolated installed-wheel checks. Test databases used fresh throwaway credentials, no host volume or application database, and were stopped/removed afterward. The final metadata-only version change is followed by frozen lock/build/artifact validation.

## Release and host boundaries

Use the existing trusted tag workflow after independent review and combined CI. Do not publish from a developer machine, move an existing tag, force dependency resolution or weaken strictness. Existing package ownership, host authorization and persistence remain unchanged. Current host adoption is a separate verified step; older artifact provenance files retain their recorded hashes.
