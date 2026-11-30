# Releases

The current npm candidate is `@signalsafe/platform-react@0.4.0`. It is the breaking 0.x minor release; the earlier registry baseline remains immutable. Publication was authorized on 2026-11-29; matching release workflows and verified registry archives establish availability. No deployment is included.

## Current dependency graph

Platform-react 0.4.0 requires data-table `^0.1.9` at runtime, plus its declared React Query and Zod dependencies. It no longer declares a platform-core peer or runtime dependency. Hosts that use profile value contracts import them from platform-core directly.

The historical preparation recorded unavailable dependencies and a stale lock; the authorized release requires their normal registry resolution. See [the current npm release preparation](typescript/docs/release-preparation.md) for the timestamped registry results, exact lock blockers, dependency order and CI commands. Do not substitute local sibling files, forge integrity fields, broaden ranges or bypass peer checks to produce a release lock.

## Release gates

Use the repository's current `.github/workflows/typescript.yml`: normal frozen npm installation on supported Node 24 or newer (with the retained Node 22 job providing supplemental compatibility coverage), strict types, lint, formatting, unchanged per-file 100% coverage, build, package-content dry run, installed-artifact checks and real packed React 18/19 consumers. The learning-react peer fixture also checks Bootstrap provider context and production Select2 initialization, validated fixture responses and cleanup. Prior isolated cohort evidence does not substitute for the pending registry-backed lock and CI jobs.

A future authorized npm release is built from `typescript/` and uses the exact matching `ts-v0.4.0` tag after required CI passes. The historical read-only preparation did not run tag or publish actions. These UI packages contain no Python implementation; Python distributions release independently in their owning repositories. Host adoption follows actual dependency availability and separately authorized integration verification.

## Historical 0.3.2 baseline

The 0.3.2 development manifest and normal npm lock used registry `@signalsafe/platform-core@0.1.1`; its public peer range was `^0.1.0`. That describes the preserved historical baseline, not the current 0.4.0 dependency graph. Its archived publication evidence remains unchanged.

## Current npm publishing: GitHub Actions OIDC

The npm package `@signalsafe/platform-react` uses trusted publishing from
`SignalSafeSoftware/platform-react`, workflow `ci.yml`. The connection permits
`npm publish` and staged publishing; separate dist-tag management is not granted.
Publishing jobs use GitHub-hosted runners, Node 24, npm 11.21.2 and scoped
`id-token: write` permission. Reusable workflow callers also grant this permission.
No `NPM_TOKEN` publishing secret or `npm whoami` precheck is required.

For the current authorized release, use `0.4.0` with immutable tag `ts-v0.4.0`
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


## Historical pre-0.4 preparation

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run the applicable TypeScript checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The 0.3.2 development manifest and normal npm lock use registry `@signalsafe/platform-core@0.1.1`; its public peer range remains `^0.1.0`. The pilot archive and first-publication sequence belong to historical preparation. Future releases still require normal frozen checks and independently verified registry archives.
