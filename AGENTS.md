# platform-core development

Preserve uncommitted work. Do not commit, push, tag, publish or deploy without explicit user authorization.
Read docs/README.md for boundaries and host adoption. Keep strict types and linting; no unsafe casts, type/lint suppressions, aliases for retired APIs, or hidden host imports.
Use servicePhilosophy for Python service foundations and sqlPhilosophy for typed repositories; domain logic belongs here, not in copies of those frameworks. Core packages own default mapped models and reusable field contracts. Hosts provide authorization, transactions, application relationships, providers and deliberate repository/service overrides. Compose services from repositories; do not add per-column bindings, response callbacks, CRUD ports or repository-to-service calls. Preserve established IDs, tables, ordering and error envelopes.
TypeScript source, docs, tests and outputs live in typescript/. Python implementations, when present, live in python/src, python/docs, python/tests and python/dist. UI packages contain no Python placeholder implementation.
Run TypeScript typecheck, lint, format checks, tests, build and pack dry-run. For core packages run Python Ruff, strict mypy, tests, build and wheel validation. Verify installed artifacts and real host integration after repinning. UI changes need accessibility and host validation. Relevant persistence/authentication changes require independent review and disposable-database verification.
Local .codex/skills contains general engineering skills and agents/openai.yaml metadata. Package-specific commands in this file and current workflows supersede copied assessment/TreeSpec instructions; use those compatibility skills only for changes to their actual contracts.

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
