# Dependency security

Maintainer: SignalSafeSoftware repository owners. Review this baseline monthly and
when workflows, package managers, default branches or publishing methods change.

## Protection baseline

- Dependabot alerts, dependency graph and automatic security updates are enabled.
- `.github/dependabot.yml` schedules version updates for the repository's owned
  manifests and workflows. Keep documented compatibility ignores; a major upgrade
  requires its normal coordinated migration.
- Every pull request runs `Dependency review`: Committed npm lockfile audits.
- Every CI run additionally audits every npm advisory severity across the full
  committed production/development/optional/peer graph using npm 11.21.2.
  `SonarCloud coverage analysis` fails explicitly when that audit or the language
  checks fail, including skipped prerequisites.
- The default branch (`main`) uses the `Dependency protection`
  repository ruleset: pull requests, resolved conversations and required checks;
  deletion and force pushes are blocked. No routine bypass is configured.
- Independent review is required where the project's contribution instructions
  require it. The ruleset does not require an unavailable second maintainer's
  approval in this single-maintainer organization.

## Required check contexts

- `Dependency review`
- `SonarCloud coverage analysis`
- `typescript / checks (24)`
- `typescript / checks (26)`
- `Required package completion`

These names match GitHub Actions check contexts. After a workflow/job rename,
update the ruleset in repository Settings → Rules before relying on the new name.
Keep required workflows eligible for every pull request to the protected branch;
workflow-level path filters can otherwise leave required checks pending forever.

GitHub's native dependency review API is unavailable under this repository's
current license. Lockfile audits provide the required vulnerability gate without
enabling paid Code Security. The existing PR dependency-review context retains
its high/critical threshold. The additional required CI audit blocks all npm
advisory severities, including informational findings. These checks evaluate the
whole lockfile rather than only the pull request's changes; advisory tools do not
replace Sonar's separate dependency-risk inventory or establish license clearance.

## Handling dependency updates

Inspect the release notes and dependency diff. Merge only after the required and
applicable checks pass. Major versions, peer/runtime changes and documented
compatibility exceptions require review and relevant integration verification;
no blanket Dependabot auto-merge is configured. Vulnerability alerts can exist
before a patch is available; enabling protection does not resolve that backlog.
Do not dismiss an alert merely to obtain a passing check.

## Dependency review — 2026-12-13

The committed lock previously selected Undici 8.14.0 through development
jsdom 31.0.1. The maintained [Undici 8.14.1 release](https://github.com/nodejs/undici/releases/tag/v8.14.1)
fixes thirteen security advisories. Both the package's development manifest and
its isolated React peer-consumer fixture now use published jsdom 31.2.0, whose
normal dependency requirement is `undici ^8.14.1`. The regenerated lock selects
8.14.1. A zero npm audit does not supersede these maintainer advisories. Runtime
package dependency ranges, public APIs and package versions remain unchanged.

Picomatch 4.0.7 is reached through development Vitest/Vite/tinyglobby/fdir file
discovery. The active [CVE-2026-138148 advisory](https://github.com/advisories/GHSA-xf29-59h2-f9gj)
describes a glob exclusion bypass and identifies no released fix; the registry's
latest version remains 4.0.7. Here discovery uses checked-in patterns and trusted
repository file names. Member, department, form and table values do not become
glob expressions, filesystem paths, archive names or file-serving rules. The
normal installed production graph excludes Picomatch. This is evidence for a
specific use review, not a blanket exemption for development dependencies.
Re-review if untrusted file/archive names enter discovery, globs become a security
boundary, runtime imports change or a maintained patch becomes available.

The distinct [CVE-2026-112366 record](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
was withdrawn as not a security issue. Keep its disposition separate from the
active advisory; neither is represented as fixed by an invented release.
Provider status changes require the authorized documented review process and
independent technical review. Local audit tools do not establish the private
Sonar hotspot, malicious-package or license-risk inventory when that inventory
is unavailable; report those gaps explicitly. The existing license policy is
unchanged, including the first-party `UNLICENSED` data-table metadata.

## npm publishing

Publishing uses the configured GitHub Actions trusted publisher and short-lived
OIDC credentials. A successful tagged OIDC publication was verified during the
November 2026 migration. npm publishing jobs do not read `NPM_TOKEN` or
`NODE_AUTH_TOKEN` secrets. Keep registry-install credentials separate from
publishing and never restore a permanent publish token as a fallback.
