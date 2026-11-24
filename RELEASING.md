# Releases

## Current npm publishing: GitHub Actions OIDC

The npm package `@signalsafe/platform-core` uses trusted publishing from
`SignalSafeSoftware/platform-core`, workflow `ci.yml`. The connection permits
`npm publish` and staged publishing; separate dist-tag management is not granted.
Publishing jobs use GitHub-hosted runners, Node 24, npm 11.21.2 and scoped
`id-token: write` permission. Reusable workflow callers also grant this permission.
No `NPM_TOKEN` publishing secret or `npm whoami` precheck is required.

For this migration, release `0.1.2` with immutable tag `ts-v0.1.2`
after the migration PR and all required checks pass. Publish only through the
workflow after merging the reviewed commit; do not move an existing release tag.
Existing quality gates, package smoke checks and approved-archive checks remain
required wherever configured. Python releases and dependency-install credentials
are independent of this npm authentication change.

Verify the GitHub publish job succeeds, npm serves the expected version/archive,
and the package's trusted publisher status becomes validated. A newly saved
connection must publish within npm's two-day validation window. Retain existing
token access until OIDC publishing is verified; disabling token publishing and
removing unused secrets is a separate follow-up. Never log credentials or OIDC tokens.


Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run both language checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The Python 0.4.0 Company-free candidate requires servicePhilosophy 0.1.2 and SQLPhilosophy 0.3.4 in the coordinated release set. The preserved canonical pilot used a vendored SQLPhilosophy override. The candidate manifest removes that override; its registry lock is intentionally not finalized against unpublished sibling versions. Regenerate the lock after those releases exist, then rerun frozen checks before publication. TypeScript and Python versions are independent. See [current release preparation](docs/release-candidate-2026-10-21.md).
