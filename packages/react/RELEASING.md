# Platform React releases

Follow the [Platform release workflow](../../README.md#label-controlled-yarn-4-releases-paused) and review the [package release notes](typescript/docs/release-preparation.md). The standalone workflow, tag names and publisher registrations below are historical and do not authorize a release.

# Historical standalone releases

Use the version in `typescript/package.json` and the matching immutable `ts-v<version>` tag. The [release notes](typescript/docs/release-preparation.md) record the dependency and compatibility changes for each candidate.

## Release gates

Use the checked-in workflows with the registry lockfile on Node 24 and 26. Require strict types, lint, formatting, per-file 100% coverage, build, packed artifact verification, React 18 and 19 consumers, the dependency audit and Sonar verification. Check the publisher inventory before tagging the verified default branch revision. Verify the published archive before updating hosts.

## Historical 0.3.2 baseline

The 0.3.2 development manifest and normal npm lock used registry `@signalsafe/platform-core@0.1.1`; its public peer range was `^0.1.0`. That describes the preserved historical baseline, distinct from the 0.4.x dependency graph. Its archived publication evidence remains unchanged.

## Current npm publishing: GitHub Actions OIDC

The npm package `@signalsafe/platform-react` uses trusted publishing from
`SignalSafeSoftware/platform-react`, workflow `ci.yml`. The connection permits
`npm publish` and staged publishing; separate dist-tag management is not granted.
Publishing jobs use GitHub-hosted runners, Node 24, npm 11.21.2 and scoped
`id-token: write` permission. Reusable workflow callers also grant this permission.
No `NPM_TOKEN` publishing secret or `npm whoami` precheck is required.

Publish only through the workflow after merging the reviewed commit. Never move an existing release tag.

Verify the GitHub publish job succeeds, npm serves the expected version/archive,
and the package's trusted publisher status becomes validated. A newly saved
connection must publish within npm's two-day validation window. Retain existing
token access until OIDC publishing is verified; disabling token publishing and
removing unused secrets is a separate follow-up. Never log credentials or OIDC tokens.


## Historical pre-0.4 preparation

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run the applicable TypeScript checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The 0.3.2 development manifest and normal npm lock use registry `@signalsafe/platform-core@0.1.1`; its public peer range remains `^0.1.0`. The pilot archive and first-publication sequence belong to historical preparation. Future releases still require normal frozen checks and independently verified registry archives.
