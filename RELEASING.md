# Releases

The current npm candidate is `@signalsafe/platform-react@0.4.0`. It is the breaking 0.x minor release; the earlier registry baseline remains immutable. Publication was authorized on 2026-11-29; matching release workflows and verified registry archives establish availability. No deployment is included.

## Current dependency graph

Platform-react 0.4.0 requires data-table `^0.1.9` at runtime, plus its declared React Query and Zod dependencies. It no longer declares a platform-core peer or runtime dependency. Hosts that use profile value contracts import them from platform-core directly.

The historical preparation recorded unavailable dependencies and a stale lock; the authorized release requires their normal registry resolution. See [the current npm release preparation](typescript/docs/release-preparation.md) for the timestamped registry results, exact lock blockers, dependency order and CI commands. Do not substitute local sibling files, forge integrity fields, broaden ranges or bypass peer checks to produce a release lock.

## Release gates

Use the repository's current `.github/workflows/typescript.yml`: normal frozen npm installation on Node 22/24, strict types, lint, formatting, unchanged per-file 100% coverage, build, package-content dry run, installed-artifact checks and real packed React 18/19 consumers. The learning-react peer fixture also checks Bootstrap provider context and production Select2 initialization, validated fixture responses and cleanup. Prior isolated cohort evidence does not substitute for the pending registry-backed lock and CI jobs.

A future authorized npm release is built from `typescript/` and uses the exact matching `ts-v0.4.0` tag after required CI passes. The historical read-only preparation did not run tag or publish actions. These UI packages contain no Python implementation; Python distributions release independently in their owning repositories. Host adoption follows actual dependency availability and separately authorized integration verification.

## Historical 0.3.2 baseline

The 0.3.2 development manifest and normal npm lock used registry `@signalsafe/platform-core@0.1.1`; its public peer range was `^0.1.0`. That describes the preserved historical baseline, not the current 0.4.0 dependency graph. Its archived publication evidence remains unchanged.
