# Platform

This workspace verifies Platform Core and React. Publishing is paused. The [import parents](upstreams.json) identify the two source histories here. Sanitization preserved the commit graph but changed commit IDs. Original signatures apply only to the private originals. Each distribution retains its own version, license, public imports and supported runtime range.

| Distribution | Source | Imported version | Original repository |
| --- | --- | --- | --- |
| `@signalsafe/platform-core` | [Core TypeScript](packages/core/typescript) | 0.1.3 | [platform-core](https://github.com/SignalSafeSoftware/platform-core/actions/workflows/ci.yml) |
| `signalsafe-platform-core` | [Core Python](packages/core/python) | 0.6.0 | [platform-core](https://github.com/SignalSafeSoftware/platform-core/actions/workflows/ci.yml) |
| `@signalsafe/platform-react` | [React](packages/react/typescript) | 0.4.3 | [platform-react](https://github.com/SignalSafeSoftware/platform-react/actions/workflows/ci.yml) |

[Core](packages/core/docs/README.md) owns reusable domain contracts and services. [React](packages/react/docs/README.md) owns controlled forms and presentation. React has no runtime dependency on Core. Applications retain permissions, persistence, routing and provider wiring.

## Verification

Use Node 24, Yarn 4.19.0 and npm 11.21.2 for the isolated install checks. Run these commands from the repository root.

```sh
yarn install --immutable --mode=skip-build
yarn dedupe --check
yarn npm audit --all --recursive
npm run audit:dependencies
yarn build:workspaces
yarn lint:tooling
yarn workspaces foreach -A run lint
yarn workspace @signalsafe/platform-core test
yarn workspace @signalsafe/platform-react test:coverage
node packages/core/scripts/check_npm_artifact.mjs
node packages/react/scripts/check_npm_artifact.mjs
node packages/react/scripts/check_react_peers.mjs
```

[Platform verification](.github/workflows/ci.yml) checks Core on Node 22 and 24, React on 24 and 26, and both supported React majors against installed archives. The single Yarn lock owns both TypeScript workspaces. npm exercises independent installations and audits the full resolved graph including optional platform packages.

The [Python matrix](.github/workflows/python.yml) runs minimum and latest compatible dependencies on Python 3.12 through 3.15 with disposable PostgreSQL 17. Use `uv sync --frozen --group dev --no-build --no-install-project` from `packages/core/python` and point `DOMAIN_DATABASE_URL` only at an isolated test database. Keep the Python lock independent.

Pull requests run package, policy, audit and coverage checks without access to Sonar credentials. Only protected main can transfer reviewed coverage to a fresh analysis runner. The private preparation step uses the main-only `sonar-verification` environment. Public verification requires the successor’s separate `public-sonar-verification` environment and project-scoped scanner and reader. Rotate both before expiry. Review the full dependency inventory even when the quality gate passes.

## Release rehearsal

Run the verification workflow with the default inputs. The two Node 24 installed consumer checks supply independent Core and React archives.
The Python 3.12 minimum job fingerprints its wheel and source distribution before consumer tests and checks both afterward. The other runtime, coverage, audit and browser checks remain required where applicable.

The rehearsal downloads only this run and attempt’s candidates. It checks the revision, digests, embedded metadata, [reviewed registry baselines](docs/release-baseline.json) and proposed distribution-specific tags. It never invokes package lifecycle hooks or writes to a registry. After an upstream release, review the registry hashes against independent release evidence before updating the baseline.

Inspect the `rehearsal-<run>-<attempt>` receipt and its artifact ID and digest in the job summary. Candidates expire after one day and the receipt after seven. Rerun the entire workflow for a new attempt. A receipt always records `publish: false` and can precede a failed gate. Occupied versions require a new version. An absent version conveys no release authorization or provenance.

## Publisher boundary

The release guides in the two imported trees describe the standalone publishers. This workspace neither publishes nor deploys. The [policy checks](tests/upstream-policies.sh) verify both historical publisher configurations without granting access. Before a separate handoff, verify source disclosure, real release versions, immutable archives, provenance, fresh registry grants and rollback with the affected consumers. Keep one publisher per distribution.

## Label-controlled Yarn 4 releases (paused)

**Next React package version.** Hosts must supply matching versions of `ag-grid-community` and `ag-grid-react`
for Data Table. Review the [peer ranges](packages/react/typescript/package.json)
against the target application before upgrading. Treat these newly declared
requirements as a consumer contract change and use a fresh version.

The public workflow can replay a single consumer-tested archive on protected
main. The candidate is public for one day. Keep ordinary verification at
`none` with a blank candidate. No rehearsal can stage, publish, or grant npm
access. [Release controls](.codex/skills/sonar-code-audit/references/publishing-enforcement.md#public-successor-boundary)
require a separate cutover before registry writes.

1. Apply exactly one release label to a same-repository version PR. Use an unused
   version. A label alone cannot start a release.
2. Merge the PR. While its merge is the tip of protected `main`, the release
   owner (`denverprogrammer`, GitHub ID `13615806`) starts the existing verification
   workflow on `main`. Choose **release_approval** from the table and enter the
   exact **release_candidate**, for example `@signalsafe/example@1.2.3-beta.0`.
   Leave any package filter at its default. This single dispatch approves that
   revision and version, including when the owner authored the PR.
3. After the complete checks and Sonar inventory pass, the release job verifies
   the current PR label, channel, version, revision and same-attempt receipt. A
   rerun cannot reuse approval. Start a new run if anything changes.

| PR label | Version | Approval | Registry tag |
| --- | --- | --- | --- |
| `release:alpha` | `X.Y.Z-alpha.N` | prerelease | `alpha` |
| `release:beta` | `X.Y.Z-beta.N` | prerelease | `beta` |
| `release:next` | `X.Y.Z-next.N` or `X.Y.Z-rc.N` | prerelease | `next` |
| `release:stable` | `X.Y.Z` | production | `latest` |

Ordinary verification uses **none** and a blank candidate. The required source
check is also available locally after installing the policy requirements.

```sh
python .codex/skills/sonar-code-audit/scripts/verify_publishing.py --root . --yarn-rehearsal --repository SignalSafeSoftware/platform
```

On Node 24, npm defines the allowed package contents. Yarn 4.19.0 packs them
offline and reports the proposed registry, access, tag and file list in a dry
run. The pack step compares every file with the npm input and permits only JSON
formatting differences in the manifest. Independent npm consumers install the
final Yarn archives, including both React peer cohorts. Python keeps its own
wheel and source checks.

The receipt binds the tested archives by SHA-256 and SHA-512 integrity. Replay
requires identical compressed bytes, even for equivalent file contents. An
approved replay downloads one candidate and its receipt by separate IDs from
the verification job, verifies the receipt hash and rejects occupied versions.
The source check covers the reviewed workflow set and rehearsal helpers.
Changes require review against the shared policy before updating its digest.

A successful rehearsal cannot prove what a live Yarn request would send or
supply publisher evidence or provenance. Publishing remains paused.

Production requires a fresh dispatch for the stable version. No label enables
registry writes. Live publishing requires a separately reviewed change with
current publisher inventory, trusted authentication, verified provenance and all
release checks. There is no publish switch, token fallback or OIDC write permission.
