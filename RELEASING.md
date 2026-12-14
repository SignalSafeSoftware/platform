# Releases

## Platform 0.1.3 npm and 0.6.0 Python

These independently versioned releases use immutable `ts-v0.1.3` and `py-v0.6.0` tags on the reviewed merge commit after every required PR and main check passes. No application deployment is part of either workflow.

Python 0.6.0 deliberately requires SQL Philosophy `>=0.4,<0.5`; the earlier 0.3.6 compatibility cohort does not satisfy this breaking release. The minimum cohort uses SQL Philosophy 0.4.0 and SQLAlchemy 2.1.10; the latest cohort resolves within `>=0.4,<0.5` and `>=2.1.10,<3`. The SQLAlchemy minimum includes the maintained fix for GHSA-r8f3-r58r-x62g; SQL Philosophy 0.4.0 already excludes the 2.0 series through its dependency contract. The same minimum/latest lanes audit and use setuptools `>=84.2.1,<85` and wheel `>=0.46.2,<1` (minimum 84.2.1/0.46.2), including transitive build tools. CI starts from the frozen development lock, then explicitly installs and audits the selected supported cohort. Release builds use the frozen lock. Both use `python -m build --no-isolation`; never introduce unrecorded isolated build dependencies. Keep both complete Python 3.12–3.15 matrices, disposable PostgreSQL, strict types/lint/format, installed artifacts and unchanged 100% coverage gates. Preserve the retired API and retained-history guidance in `python/docs/README.md`.

TypeScript 0.1.3 has no runtime package dependencies. Publish it before learning-core 0.2.0 and learning-react 0.3.0, which consume its new direct helpers. Platform-react 0.4.0 no longer declares a platform-core peer; use each consumer's actual manifest as the dependency authority. Verify the registry tarball's runtime/declarations against the reviewed source and record its registry integrity before host adoption.


## Current npm publishing: GitHub Actions OIDC

The npm package `@signalsafe/platform-core` uses trusted publishing from
`SignalSafeSoftware/platform-core`, workflow `ci.yml`. The connection permits
`npm publish` and staged publishing; separate dist-tag management is not granted.
Publishing jobs use GitHub-hosted runners, Node 24, npm 11.21.2 and scoped
`id-token: write` permission. Reusable workflow callers also grant this permission.
No `NPM_TOKEN` publishing secret or `npm whoami` precheck is required.

The earlier authentication migration released `0.1.2` with immutable tag `ts-v0.1.2`. For current releases, wait for the release PR and all required checks. Publish only through the
workflow after merging the reviewed commit; do not move an existing release tag.
Existing quality gates, package smoke checks and approved-archive checks remain
required wherever configured. Python releases and dependency-install credentials
are independent of this npm authentication change.

Verify the GitHub publish job succeeds, npm serves the expected version/archive,
and the package's trusted publisher status becomes validated. A newly saved
connection must publish within npm's two-day validation window. Retain existing
token access until OIDC publishing is verified; disabling token publishing and
removing unused secrets is a separate follow-up. Never log credentials or OIDC tokens.

## Python publishing: GitHub Actions OIDC

The `signalsafe-platform-core` publisher runs directly in `ci.yml`, job
`publish-python`, on a GitHub-hosted runner with `environment: pypi` and job-scoped
`id-token: write`. The separate `build-python-release` job has only read permission;
it performs the guarded frozen build and installed-artifact checks, requires only
the declared regular wheel/sdist pair and unique manifest-matching Name/Version
headers in each archive's regular canonical metadata entry, and uploads an immutable artifact named for
the exact revision, run and attempt. The publisher downloads that artifact by the
same-run producer's ID with digest mismatch treated as an error, then runs only
the PyPA upload action. It does not check out source, install dependencies, build
distributions or execute package code. The existing `attestations: false` setting
is retained. Its PyPI trusted publisher must match owner
`SignalSafeSoftware`, repository `platform-core`, workflow filename `ci.yml` and
environment `pypi`. PyPI does not support a reusable workflow as the trusted
publisher, so `python.yml` owns the reusable checks and `ci.yml` owns publication.
The npm connection also uses its calling workflow identity, `ci.yml`.

Python publication still requires a matching immutable `py-v<version>` tag on the
fetched current default revision, successful checks for both languages and all
supported Python cohorts, complete advisory/Sonar/native coverage qualification,
and the frozen-lock, non-isolated release build. Pull requests, ordinary main
pushes, manual check runs and `ts-v*` tags do not publish Python distributions.
The PyPA action obtains short-lived credentials through OIDC; no
`PYPI_API_TOKEN` is declared, forwarded or used by these workflows. Dependency
installation credentials remain separate. Existing registry credentials are not
revoked by this source migration.

Verify the registry-side trusted connection separately. A successful check-only
run or skipped publish job establishes no authentication proof. After an
explicitly authorized release, verify the successful OIDC publisher and downloaded
wheel/sdist identities before recording end-to-end publication as verified. This
migration does not change package versions, create tags or authorize publication.


## Historical pre-0.6 release preparation

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run both language checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The Python 0.4.0 Company-free candidate requires servicePhilosophy 0.1.2 and SQLPhilosophy 0.3.4 in the coordinated release set. The preserved canonical pilot used a vendored SQLPhilosophy override. The candidate manifest removes that override; its registry lock is intentionally not finalized against unpublished sibling versions. Regenerate the lock after those releases exist, then rerun frozen checks before publication. TypeScript and Python versions are independent. See [current release preparation](docs/release-candidate-2026-10-21.md).
