# Release reconciliation — 2026-11-15

The published React compatibility release is `@signalsafe/platform-react@0.3.0`. It expands the supported React peer range to `^18.3.1 || ^19.3.1`, with no public production component changes.

## Verified publication

| Evidence | Verified value |
| --- | --- |
| Immutable tag | [`ts-v0.3.0`](https://github.com/SignalSafeSoftware/platform-react/tree/ts-v0.3.0) |
| Source commit | `7e46e0a9e4c912ecdae6c09622b688ef240d8647` |
| Owning CI and publisher | [Successful Node 22/24 checks and publication](https://github.com/SignalSafeSoftware/platform-react/actions/runs/43804434062) |
| Public archive | [npm 0.3.0 tarball](https://registry.npmjs.org/@signalsafe/platform-react/-/platform-react-0.3.0.tgz) |
| Archive SHA-256 | `bc8ca3b3d3af08b8ef72823288d0d1649f0537ee59938091611990bc4dcaea54` |
| Registry integrity | `sha512-HPD4ijmwUedxuz0PZGWq/AUcr/W95lhf06ZylaS8YzeVE+BQ7LLS22Q4N/hReH1RuAKPzbsRgEusA9LcSzKItA==` |
| Complete archive parity | All 13 archive members matched the reviewed pack from immutable `ts-v0.3.0`, including runtime and declarations. |

The canonical owning checkout also passed a fresh normal committed-lock install on Node 24.16.0/npm 11.21.2, audit with zero vulnerabilities, types, lint, format checks, 11 tests, build, pack dry-run, clean installed-artifact validation and both React peer consumer gates. The original ignored environments and historical artifacts are preserved privately. At the documentation-only follow-up, the main pack differed from the immutable published archive only in Markdown; runtime, declarations, dependencies, locks, versions and tags were unchanged. The later TypeScript 7 development change is described below. The published archive is not rebuilt or republished. Application deployment remains a separate acceptance step.

## Dependency decisions

The maintenance consolidation retained the ancestry of compatible dependency PRs and the existing immutable-tag publisher. This follow-on also includes original [PR #5](https://github.com/SignalSafeSoftware/platform-react/pull/5) and aligns development React, React DOM and renderer at 19.3.1, with React/DOM types 19.3.0 and renderer types 19.3.1. A fresh normal lock resolves one React runtime; neither forced resolution nor legacy peer bypass is used.

The published 0.3.0 release used TypeScript 5.9.3. The original [PR #3](https://github.com/SignalSafeSoftware/platform-react/pull/3) failed with three TS2320 inherited-property conflicts in React Bootstrap 2.10.10's unused NavbarCollapse/Tabs declarations on both Node jobs ([original run](https://github.com/SignalSafeSoftware/platform-react/actions/runs/43803270146)). The same errors reproduce against current main with TypeScript 7.0.2; React Bootstrap 2.10.10 remains the latest stable 2.x release.

The development repair keeps TypeScript 7.0.2 and imports only the four components used by these forms through the published CJS files selected by Bootstrap's component proxies. Each binding uses `ComponentModule.default ?? ComponentModule` to support both the declared default wrapper and Node's direct CommonJS default. This preserves component identity and compound members such as Form.Control and Card.Header. Bare directory imports are unsuitable for native ESM, and direct ESM build files contain extensionless internal imports. The existing native installed-artifact and packed consumer gates therefore remain required. No generic adapter, cast, ambient shim, compiler weakening, fork, dependency override or peer-range change is introduced.

This establishes strict TypeScript 7 compatibility for the package's form dependency graph; it does not claim to fix all upstream Bootstrap declarations. Importing Bootstrap's full barrel can still reproduce the unrelated Navbar/Tabs conflicts. This development follow-up neither changes the immutable 0.3.0 archive nor publishes a new version or repins a host.

## Verification and compatibility

Both React 18.3.1 and 19.3.1 are tested through normal strict-peer installs of the packed archive. Each clean consumer checks strict public TypeScript declarations with `skipLibCheck: false`, one React runtime and actual component editing, save/cancel and disabled behavior. The learning consumer also loads the actual MDX editor. The CI checks use published npm 11.21.2, compatible with the existing Node minimum, because Node 22's bundled npm 10.9.9 crashes internally in the strict MDX peer resolver (`edgesOut`). Both packed peer consumers also passed on an isolated actual Node 22.19.0/npm 11.21.2 toolchain. No resolver flag bypass is used. The permanent `scripts/check_react_peers.mjs` gate runs in the existing Node 22/24 CI matrix, alongside source types, lint, formatting, tests, build and the existing installed-artifact check.

The prior 0.2.6 maintenance tag and published 0.3.0 are separate immutable releases. Host adoption is verified independently of publication. Existing historical archive hashes remain unchanged.

## Release and host boundaries

Publication completed through the established trusted `ts-v0.3.0` workflow after independent review and passing combined CI. Future releases use the same required gates. Do not publish from a developer machine, move tags, weaken strictness or alter package ownership, authorization or persistence. Python publication is not part of either UI package.

The refreshed original dependency PR head is also reconciled with this tested main graph. Its ancestry is retained without reverting matching React peers or the cross-platform lock.
