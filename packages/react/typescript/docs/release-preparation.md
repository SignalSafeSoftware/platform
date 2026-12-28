# 0.5.0 AG Grid peers

Compared with 0.4.3, the public exports and runtime dependency ranges are unchanged. Hosts must now explicitly provide matching AG Grid Community and React packages for Data Table. Use the [peer ranges](../package.json) and verify that the host resolves a single compatible pair.

Earlier entries describe historical releases. Their publication instructions and approvals do not apply to this candidate.

# 0.4.3 table sizing

Table height follows resize notifications on the next animation frame. Multiple notifications share one pending measurement, which is cancelled on unmount. Initial and content-change measurements remain synchronous.

The runtime now requires `@signalsafe/data-table ^0.1.11` and `@tanstack/react-query ^5.108.7`. The React Bootstrap peer range starts at 2.10.10 and remains below 3. Check host locks and both supported React versions before adoption. No imports or stylesheet selectors change.

# 0.4.2 quality release

Compatible patch based on published 0.4.1. Dialog/footer contexts are stable, semantic groups retain shared styling, and focus/controlled-boundary behavior is covered through DOM tests. Unexpected console errors and warnings fail tests. Vitest uses its native loader and a single private-workspace runner; jsdom is updated to remove the old parse5 subtree. Publication is authorized by the current package-quality request and remains behind remote gates and immutable-tag publication. Verify registry archive bytes before dependent adoption.

# @signalsafe/platform-react 0.4.0 npm release preparation

Release version: `0.4.0`. Publication was authorized on 2026-11-29; matching release workflows and verified registry archives establish availability. No deployment is included.

## Candidate boundary

This is an intentional 0.x minor break: `/profiles`, ProfileFormSection, PasswordFormSection and MemberForm edit-user mode are retired without aliases. AccountFormFields replaces superseded sections; MemberForm has explicit sections/actions. Value-only PasswordFormValues remains in `/passwords`, and profile values stay in platform-core. Generic presentation modules compose the existing data-table owner. There is no platform-core peer or runtime dependency in this manifest.

The previous locked workspace version is `0.3.2`. Do not broaden dependency ranges, restore retired APIs or weaken types/coverage to make installation succeed. Python distribution versions and releases are independent.

## Historical registry observation

Checked `2026-11-30T02:15:28.000Z` against `https://registry.npmjs.org`. At that observation the package's own version was not published. Required SignalSafe dependency results were:

| Dependency               | Declared requirement | Registry result            |
| ------------------------ | -------------------- | -------------------------- |
| `@signalsafe/data-table` | `^0.1.9`             | Unavailable: registry E404 |

The failed normal lock probe uses Node 24.16.0, npm 11.21.2, `--package-lock-only --ignore-scripts --strict-peer-deps`, normal registry resolution and no sibling archive, file/link substitution, override, forced resolution or fabricated integrity. Its first unavailable requirement is recorded in `/private/tmp/npm-domain-owner-release-preparation/platform-react/normal-lock-probe.log`. Availability is a timestamped observation and must be rechecked before proceeding.

## Lock regeneration and release order

At the historical preparation observation, `package-lock.json` was stale for: `version`, `dependencies`, `devDependencies`, `peerDependencies`. Its workspace record was `0.3.2` while the manifest was `0.4.0`. It was deliberately left unchanged then because required registry versions are unavailable; a hand-edited version field would not produce a valid resolution graph.

API Philosophy 0.3.6 and platform-core 0.1.3 must be available before learning-core 0.2.0 can resolve normally. Data-table 0.1.9 must be available before platform-react 0.4.0. Learning-react 0.3.0 follows both owners and every declared editor/simulator dependency; each lower owner's guide determines its own upstream ordering. Existing 0.x caret ranges remain narrow: `^0.2.0` excludes 0.3, `^0.4.0` excludes 0.5, and `^0.1.x` excludes 0.2.

Upstream publication is a prerequisite and is part of the separately staged authorized release. Once all requirements resolve, regenerate the lock with npm, inspect its actual resolved URLs/integrities and workspace version, then require `npm ci` and the complete unchanged CI gates. Do not copy the sealed cohort's archive hashes into a registry lock.

## Normal release verification after prerequisites exist

Run from this repository root, using the Node 22 and Node 24 jobs in `.github/workflows/typescript.yml`. The UI workflow explicitly installs npm 11.21.2; use that normal toolchain when regenerating and checking its lock.

```sh
npm install --package-lock-only --ignore-scripts --strict-peer-deps --no-audit --no-fund
npm ci --ignore-scripts
npm run typecheck --workspace @signalsafe/platform-react
npm run lint --workspace @signalsafe/platform-react
npm run format:check --workspace @signalsafe/platform-react
npm run test:coverage --workspace @signalsafe/platform-react
npm run build
npm run pack:dry-run --workspace @signalsafe/platform-react
node scripts/check_npm_artifact.mjs
node scripts/check_react_peers.mjs
git diff --check
```

Only actual workflow and verification receipts establish which normal-registry gates passed. Artifact checks verify the package's freshly built archive using the owning CI mechanism; do not pass local sibling dependency-artifact overrides to the registry release check. UI peer consumers must keep React 18/19, real production bundling and provider-context checks; learning-react also verifies both real Select2 controls and generated response parsers.

A future npm publication is controlled by the matching `ts-v0.4.0` workflow tag and separately granted authorization after required CI passes. No release tag or publication command was run during the historical read-only preparation. After registry publication, hosts need a separately authorized coordinated adoption and fresh type/build/integration checks; DeliveryPlus normal manifests remain unchanged here.

## Existing evidence and limits

The reviewed cohort passed 109 owner tests with unchanged 100% per-file coverage, strict types/build/lint/format, actual packed React 18/19 consumers and host account/invitation integrations. This is prior candidate evidence, not proof that the current registry-only lock or CI passes.

The immutable 15-package local review manifest has SHA-256 `468d82186ad1e32e6f836b2951cb00504ffed65a0a69d42a8b45bcc919becf81`; learning-react's sealed archive has SHA-256 `8f8cdbfd913668258bc923873f54d1a585300f6144015115cbe79d55c4abf588`. This preparation does not modify either archive or its receipts. The local cohort proves candidate behavior; it does not resolve the missing registry dependencies or repair canonical locks.

A future archive containing finalized release documentation or lock metadata receives a new reviewed identity. Compare every runtime JavaScript, declaration, CSS and resource byte with the sealed candidate and record the new archive hash; never overwrite or relabel the preserved cohort.

## Supported Node floor

Normal installation and release tooling require Node 24 or newer, matching the declared dependency graph. Existing Node 22 CI jobs are supplemental compatibility checks; they do not advertise supported strict installation on Node 22. React 18/19 browser support and every existing CI gate remain unchanged.

## Current registry lock and owner verification

The data-table 0.1.9 prerequisite is published and anonymously verified. The current lock resolves that exact registry version, records its real integrity and identifies this workspace as 0.4.0. Normal Node 24 strict-peer/engine installation passed; no local sibling artifact, source alias or dependency-resolution bypass is used. The owner suite passes all 109 tests at the unchanged per-file 100% statement, branch, function and line thresholds. The release still requires fresh packed artifact/React 18–19 checks, all required PR/default-branch CI and final registry archive verification.

## Portable declaration build floor

Build declarations with `@types/react@18.3.31` and matching React DOM 18 types, while preserving the actual React 19 owner runtime and packed React 18/19 consumer gates. Inferring public declarations from React 19 alone expands child returns and changes ref variance incompatibly with React 18. The table-height hook explicitly includes its actual initial null in its ref value type; packed consumers verify both JSX ref assignment and nullable current. Runtime JavaScript and CSS remain unchanged from the reviewed candidate.
