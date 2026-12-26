# Platform development

Preserve existing work. Commit or push only with explicit authorization. Never publish, tag or deploy from staging. Keep the original publishers active.

Read README.md and the affected package's docs/README.md before changes. Use the root Yarn 4 workspace and Core's Python uv lock. Use npm for pack and independent consumer checks. Preserve separate distribution versions and contracts. Keep TypeScript under each package's typescript directory and Python only in packages/core/python. Do not add hidden host imports, retired aliases, unsafe casts or lint suppressions.

Core owns reusable models, repositories and services. Preserve caller-owned transactions, authorization, identity mappings, ordering and errors. Keep React independent of Core. Preserve the original verification matrices, type and quality gates, installed consumers and host integration after repinning. UI changes need accessibility review. Persistence and authentication changes require independent review and disposable database verification.
<!-- shared-sonar-policy:start -->

## Required Sonar and dependency verification

Before completing package code, configuration or dependency changes, read and
follow the
[shared Sonar code and dependency audit](.codex/skills/sonar-code-audit/SKILL.md).
This is a required completion and merge check, even when CI and the quality
gate pass.

Use fresh evidence for the final revision and inspect code issues, security
hotspots and the separate dependency-risk inventory, including new advisories
against unchanged dependencies. Cover owned languages/manifests and
direct/transitive production/development dependencies. Reconcile repository and
provider inventories. Require zero unresolved actionable findings/risks and 100%
overall/new coverage for eligible owned authored executable code, including
scripts/examples and nested languages. Enforce raw uncovered counts and complete
inventories in CI; a runtime-only report or rounded badge is insufficient. Fix
all in-scope findings or record an evidence-backed, properly reviewed false-positive
or safe disposition; Accepted genuine risk remains incomplete. Explicitly report remaining
risks and unavailable verification. Preserve stronger existing gates and run the
owning package's required checks. A skill instruction or passing gate does not
establish that the actual findings were reviewed.

Enforce the shared OIDC publication policy in required CI and every eligible
publication path. Reject token fallbacks and unexpected/wildcard/obsolete trusted
publishers. Publishing requires a complete reviewed registry inventory no older
than seven days; recorded evidence is not a live registry query. Keep archived
and RuleAtlas repositories excluded and preserve stronger package requirements.
<!-- shared-sonar-policy:end -->

## Generated code

When preparing a commit, reviewing generated files or changing generation or artifact tracking, follow [Generated code hygiene](.codex/skills/generated-code-hygiene/SKILL.md).

## Dependency updates

Follow [Dependency lifecycle management](.codex/skills/dependency-lifecycle-management/SKILL.md) for version selection, support reviews and routine or security patches.
