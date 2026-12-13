# Dependency security

Maintainer: SignalSafeSoftware repository owners. Review this baseline monthly and
when workflows, package managers, default branches or publishing methods change.

## Protection baseline

- Dependabot alerts, dependency graph and automatic security updates are enabled.
- `.github/dependabot.yml` schedules version updates for the repository's owned
  manifests and workflows. Keep documented compatibility ignores; a major upgrade
  requires its normal coordinated migration.
- Every pull request runs `Dependency review`: Committed npm lockfile audits and Python lockfile audit.
- Every CI run also audits the complete npm lock at every advisory severity,
  including development, optional and peer dependencies, and every hash-bound
  registry package/version in `python/uv.lock`, including platform-specific
  entries. The required `SonarCloud coverage analysis` check explicitly fails
  when either language workflow or the full advisory audit fails; a skipped
  prerequisite cannot silently pass verification.
- The default branch (`main`) uses the `Dependency protection`
  repository ruleset: pull requests, resolved conversations and required checks;
  deletion and force pushes are blocked. No routine bypass is configured.
- Independent review is required where the project's contribution instructions
  require it. The ruleset does not require an unavailable second maintainer's
  approval in this single-maintainer organization.

## Required check contexts

- `Dependency review`
- `SonarCloud coverage analysis`
- `python / checks (3.12)`
- `python / checks (3.13)`
- `python / checks (3.14)`
- `typescript / checks (22)`
- `typescript / checks (24)`

These names match GitHub Actions check contexts. After a workflow/job rename,
update the ruleset in repository Settings → Rules before relying on the new name.
Keep required workflows eligible for every pull request to the protected branch;
workflow-level path filters can otherwise leave required checks pending forever.

GitHub's native dependency review API is unavailable under this repository's
current license. Lockfile audits provide the required vulnerability gate without
enabling paid Code Security. The existing PR dependency-review context retains
its high/critical npm threshold. The required CI audit additionally blocks every
npm advisory severity, including informational findings, and every reported
Python vulnerability. These checks evaluate the whole lockfile, rather than only
the pull request's changes. Advisory tools complement the separate Sonar
dependency-risk inventory and do not establish license clearance.

## Handling dependency updates

Inspect the release notes and dependency diff. Merge only after the required and
applicable checks pass. Major versions, peer/runtime changes and documented
compatibility exceptions require review and relevant integration verification;
no blanket Dependabot auto-merge is configured. Vulnerability alerts can exist
before a patch is available; enabling protection does not resolve that backlog.
Do not dismiss an alert merely to obtain a passing check.

## SQLAlchemy security minimum — 2026-12-13

The package now requires SQLAlchemy `>=2.1.10,<3`, and the minimum CI cohort uses
2.1.10. The normal lock upgrade changes SQLAlchemy from 2.1.9 to 2.1.10 and updates
this package's declared dependency metadata; other resolved packages are
unchanged. SQL Philosophy 0.4.0 already requires SQLAlchemy `>=2.1.9,<2.2`, so
SQLAlchemy 2.0.59 cannot satisfy this package's existing dependency graph. Normal
dependency resolution verifies that conflict; the explicit 2.1.10 floor advances
the effective minimum to its maintained security patch.

The maintainer's [GHSA-r8f3-r58r-x62g advisory](https://github.com/sqlalchemy/sqlalchemy/security/advisories/GHSA-r8f3-r58r-x62g)
identifies affected releases below 2.0.59 and from 2.1.0b1 through 2.1.9. The
[2.1.10 release announcement](https://www.sqlalchemy.org/blog/2026/12/04/sqlalchemy-2.1.10-released/)
confirms the supported patch. Platform Core uses fixed mapped identifiers and
bound repository values; that usage context is not used to retain the vulnerable
dependency. A zero pip-audit or Sonar inventory does not supersede an applicable
maintainer advisory. Package source, API behavior and host-owned authorization
or transactions are unchanged; a local candidate is not registry publication or
host adoption.

## Picomatch review — 2026-12-13

The npm lock selects Picomatch 4.0.7 only through development tooling:
Vitest 5.1.0, Vite 8.3.8 and tinyglobby/fdir test discovery. The active
[CVE-2026-138148 advisory](https://github.com/advisories/GHSA-xf29-59h2-f9gj)
describes glob-filter exclusion bypass. It does not identify a released fix;
the registry's latest release remains 4.0.7. The advisory has no reviewed
machine-readable package range, so a zero npm audit does not close the separate
Sonar record.

Here Vitest discovers checked-in source and tests using fixed repository
configuration. Imported profile or invitation values do not become file names,
glob patterns, file-serving exclusions or authorization rules. The normal
TypeScript package has no runtime dependencies; the installed consumer is
verified to exclude Picomatch. This supports a use-specific review, not a
blanket exemption for development dependencies or a claim of an upstream fix.
Re-review if untrusted file/archive names enter discovery, a glob becomes an
access-control boundary, runtime imports change, or a fixed release appears.

The separate [CVE-2026-112366 advisory](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
was withdrawn as not a security issue. Its disposition must cite that withdrawal,
not an invented patched version. The active and withdrawn Sonar records remain
distinct and require the platform's legitimate documented review process.

## npm publishing

Publishing uses the configured GitHub Actions trusted publisher and short-lived
OIDC credentials. A successful tagged OIDC publication was verified during the
November 2026 migration. npm publishing jobs do not read `NPM_TOKEN` or
`NODE_AUTH_TOKEN` secrets. Keep registry-install credentials separate from
publishing and never restore a permanent publish token as a fallback.

The build-system Wheel minimum is 0.46.2, excluding the versions affected by [CVE-2026-24049](https://github.com/pypa/wheel/security/advisories/GHSA-8rrh-rw8j-w5fx). The current normal build uses an already fixed tool version; this also makes the declared minimum safe.
