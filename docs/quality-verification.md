# Complete package qualification

The root CI workflow qualifies the actual checkout across both independently
versioned distributions. A successful language job or rounded Sonar badge alone
is insufficient. `Required package completion` requires TypeScript, Python, the
full dependency audit and trusted exact-revision Sonar verification to succeed;
a skipped or unavailable result fails completion.

## Executable ownership and coverage

`sonar-coverage.json` inventories native reports for TypeScript runtime helpers,
the executable Vitest configuration, Python runtime modules, CI evidence/audit/
release helpers and the shared verification implementation. Every eligible file
must have nonempty native coverage records and zero uncovered lines, branches or
functions. The shared checker suite requires 100% branch coverage independently
of the package Python report. Its hash-pinned tooling requirement is also indexed
for composition analysis. Sonar imports both language reports and the shared
checker XML instead of substituting a single runtime-only percentage.

The exact exceptions are a TypeScript interface erased at compilation and four
Python namespace files containing only docstrings. They remain explicitly
identified with substantive ownership reasons. The two standalone artifact
assertion harnesses are test inputs: they validate the normal packed npm archive
and installed Python wheel/sdist in disposable directories. Neither is reusable
package implementation. Configuration is executable and is measured by Node's
native test coverage rather than being labeled a test.

The tested CI helpers normalize only source filenames. They preserve every
native counter, reject absent/ambiguous/escaping/symlinked sources and stale
checkout revisions, and seal reports only after validation. The full file
inventory checks source/test classification before the scan. Shared verification
then checks the scanner task, exact revision and gate, complete active findings
and hotspot/dependency inventories, raw overall/new uncovered counts, scope and
Git default-branch identity. Missing metrics, credentials or analysis remain
failures rather than inferred zeroes. PR qualification does not replace fresh
post-merge default-branch verification.

## Supported dependency and artifact checks

TypeScript runs on Node 22 and 24, with strict types, warning-free lint, formatting,
complete coverage, build and normal pack checks. The isolated packed-package
consumer imports all five public subpaths, compiles strictly against shipped
`.d.ts` files and exercises runtime expiry, UUID, database-safe text and timestamp
precision without repository source imports.

Python runs on 3.12, 3.13, 3.14 and 3.15 against both minimum and latest supported
service/repository/ORM cohorts. Minimum versions are ServicePhilosophy 0.1.2,
SQL Philosophy 0.4.0 and SQLAlchemy 2.1.10. Latest cohorts follow the actual declared
ranges, including SQLAlchemy `<3`. Every actual installed cohort is audited;
lock-only success does not establish that a supported minimum is safe. Ruff,
strict mypy, full branch coverage, wheel/sdist builds and installed-artifact
assertions remain required. Persistence tests use an explicitly disposable
PostgreSQL database and preserve caller-owned transactions.

Setuptools and wheel are explicit locked development dependencies with the same
bounds as the declared PEP 517 requirements. All CI and release builds use
`python -m build --no-isolation`, so both sdist and wheel construction use the
audited installed toolchain rather than resolving an unrecorded isolated graph.
The minimum cohort also builds with setuptools 84.2.1 and wheel 0.46.2; the latest
cohort audits and builds with the latest supported versions. The release lane
uses the frozen lock. Build checks still reject unmet PEP 517 requirements.

The separate audit inventories every registry version and every artifact hash
in `python/uv.lock`, the full npm production/development/optional/peer graph, and
the hash-pinned shared checker tool. No severity threshold hides lower-severity
known advisories. Provider SCA includes malicious-package and configured license
policy findings as supported; advisory-tool success does not replace it.

## Existing release triggers

Existing `ts-v*` and `py-v*` tag publishers wait for complete qualification. A tag
must identify the fetched current default revision and match the corresponding
manifest version. The checker first establishes the same default-branch scope
for its scan. This change neither increments versions nor creates tags or
registry releases. Publishing still uses the existing npm/PyPI workflows.
