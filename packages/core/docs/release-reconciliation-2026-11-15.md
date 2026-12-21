# Release reconciliation — 2026-11-15

The published maintenance release is `@signalsafe/platform-core@0.1.1` and Python `0.4.1`.

An anonymous current npm lookup verified the prior `0.1.0` release; PyPI verified Python `0.4.0`. Earlier October candidate reports are historical. The publication receipt below supersedes those preparation-only registry observations; it does not claim automatic host adoption.

## Published release checkpoint — 2026-11-15

`@signalsafe/platform-core@0.1.1` is public on npm and `signalsafe-platform-core@0.4.1` is public on PyPI. The immutable [`ts-v0.1.1`](https://github.com/SignalSafeSoftware/platform-core/tree/ts-v0.1.1) and [`py-v0.4.1`](https://github.com/SignalSafeSoftware/platform-core/tree/py-v0.4.1) tags identify reviewed source `34e8b4ad6917e7b4efffe7a820ec1b2d0465a851`. The existing [npm publisher](https://github.com/SignalSafeSoftware/platform-core/actions/runs/43798486711) and [PyPI publisher](https://github.com/SignalSafeSoftware/platform-core/actions/runs/43798490464) passed their required checks.

The downloaded public npm archive has SHA-256 `2eca7dd4a573f85b866e272d89d8884964426d6f6b797086b1acdddcc444638a`; all 9 members match the reviewed source pack. The public Python wheel has SHA-256 `7583361fa22b8163a43b629edef30480c3988526407f10f0e821c8535479cae1`; all 19 runtime members match the tagged source. These are publication receipts; the older extraction and preparation notes below retain their historical dates.

The normal canonical checkout now uses committed-lock npm and UV installations. All 15 owning local checks passed: strict TypeScript types, lint, formatting, tests, build and packed-artifact validation; Python Ruff, formatting, strict mypy, all 21 tests with zero skips against disposable PostgreSQL 17, build and installed-wheel validation. Original ignored environments and outputs were inventoried and preserved before replacement; source, locks, file modes, index and release refs stayed unchanged. The temporary databases and credential files were removed. Host adoption and application deployment remain separate checks.

## Combined dependency decisions

Included original pull requests: #1, #3, #4, #7, #8, #10, #13, #14, #16, #17, #18. Their head ancestry is retained through the reviewed consolidation merge; the existing tag publishers completed trusted CI before publication.

Vitest and its coverage provider use matching 5.0.5 versions. Package-content dry runs use `npm pack --dry-run --ignore-scripts`, which does not reject an already-published version as `npm publish --dry-run` now does. The installed artifact check and actual immutable tag/version publication workflow remain required.

## Verification and compatibility

Strict source types, lint, formatting, tests, build, pack dry-run and package artifact checks remain enabled. The core TypeScript package remains framework independent; React peer policy belongs to the separately versioned React packages. No public production source was changed in this reconciliation.

The combined Python branch passed frozen UV installation, Ruff and format checking, strict mypy, all 21 tests with zero skips on an isolated PostgreSQL 17 database, wheel/sdist building, and isolated installed-wheel checks. Test databases used fresh throwaway credentials, no host volume or application database, and were stopped/removed afterward. The final metadata-only version change is followed by frozen lock/build/artifact validation.

## Release and host boundaries

Use the existing trusted tag workflow after independent review and combined CI. Do not publish from a developer machine, move an existing tag, force dependency resolution or weaken strictness. Existing package ownership, host authorization and persistence remain unchanged. Current host adoption is a separate verified step; older artifact provenance files retain their recorded hashes.
