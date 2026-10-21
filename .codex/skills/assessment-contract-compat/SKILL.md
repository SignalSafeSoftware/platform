---
name: assessment-contract-compat
description: "Change assessment scoring, replay, outcome tallies or Python persistence/service contracts while preserving numeric semantics, host boundaries and installed package compatibility."
metadata:
  short-description: "Preserve assessment parity and host boundaries"
---

# Assessment contract compatibility

Read `AGENTS.md` and `contracts/semantics.md`. Deterministic numeric behavior is
shared across Python and TypeScript; Python service/persistence APIs are explicit
infrastructure modules, not additions to the TypeScript scoring contract.

For scoring, replay or outcome changes, update both implementations and common
fixtures when behavior changes. Preserve exact integer serialization, ordered finite
binary64 arithmetic, signed outcome weights, stable errors and lazy replay failure
order. Do not infer product outcomes or scoring dimensions.

For Python repositories/services, keep mapped models, ownership predicates,
lifecycle validation, commit/savepoint orchestration and host report DTOs in their
hosts. Never introduce implicit commits or unscoped history/attempt reads. Use
servicePhilosophy and sqlPhilosophy dependencies rather than copying their source.
Verify scope denial, ordering, pagination and rollback; real lock/concurrency changes
need disposable PostgreSQL verification, not a SQLite-only claim.

Follow the executable gates in `.github/workflows/quality.yml`; isolated artifact
checks must cover installed public imports and serialized parity. Read
`python/docs/README.md`, `typescript/docs/learner/README.md` or `RELEASING.md` only
when the affected boundary needs that guidance. Existing host instructions determine
host integration checks. Preserve unrelated work and do not publish without explicit
user authorization.
