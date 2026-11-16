# Release reconciliation — 2026-11-15

The current follow-on candidate is `@signalsafe/platform-react@0.3.0`. It expands the supported React peer range to `^18.3.1 || ^19.3.1`, with no public production component changes.

## Dependency decisions

The maintenance consolidation retained the ancestry of compatible dependency PRs and the existing immutable-tag publisher. This follow-on also includes original [PR #5](https://github.com/SignalSafeSoftware/platform-react/pull/5) and aligns development React, React DOM and renderer at 19.3.1, with React/DOM types 19.3.0 and renderer types 19.3.1. A fresh normal lock resolves one React runtime; neither forced resolution nor legacy peer bypass is used.

TypeScript remains 5.9.3: open [PR #3](https://github.com/SignalSafeSoftware/platform-react/pull/3) produces three TS2320 inherited-property conflicts in the published React Bootstrap 2.10.10 declarations, including on the coherent React 19 graph. No suppression, `skipLibCheck`, patched dependency or prerelease is used. Its head is deliberately not merged.

## Verification and compatibility

Both React 18.3.1 and 19.3.1 are tested through normal strict-peer installs of the packed archive. Each clean consumer checks strict public TypeScript declarations with `skipLibCheck: false`, one React runtime and actual component editing, save/cancel and disabled behavior. The learning consumer also loads the actual MDX editor. The CI checks use published npm 11.21.2, compatible with the existing Node minimum, because Node 22's bundled npm 10.9.9 crashes internally in the strict MDX peer resolver (`edgesOut`). Both packed peer consumers also passed on an isolated actual Node 22.19.0/npm 11.21.2 toolchain. No resolver flag bypass is used. The permanent `scripts/check_react_peers.mjs` gate runs in the existing Node 22/24 CI matrix, alongside source types, lint, formatting, tests, build and the existing installed-artifact check.

The prior 0.2.6 maintenance tag and this candidate are separate immutable releases. Publication and host adoption must be verified independently; a local candidate or older provenance record is not a publication receipt. Existing historical archive hashes remain unchanged.

## Release and host boundaries

Use the established trusted `ts-v0.3.0` workflow only after independent review and passing combined CI. Do not publish from a developer machine, move tags, weaken strictness or alter package ownership, authorization or persistence. Python publication is not part of either UI package.

The refreshed original dependency PR head is also reconciled with this tested main graph. Its ancestry is retained without reverting matching React peers or the cross-platform lock.
