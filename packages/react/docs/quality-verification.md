# Package completion verification

The package's required CI result combines both Node cohorts, the full locked
dependency audit and fresh exact-revision Sonar verification. A skipped scan,
missing credential, missing inventory or incomplete coverage report fails this
result. Tag publication depends on this result and requires the matching package
version at the actual current Git default revision. Existing release tags and
package versions are unchanged by this work.

`npm run test:coverage --workspace @signalsafe/platform-react` enforces 100%
statements, branches, functions and lines per executable source/tooling file.
Native Node coverage separately imports and verifies the real Vitest configuration.
The covered CI helper normalizes source paths without changing any hit counters
and seals the actual checkout revision. The shared Sonar verifier has its own
100% branch-covered suite and is indexed as authored Python code.

The CI normalization helper invokes `/usr/bin/git` directly on the owning Ubuntu
runner (also available for local macOS verification), so its revision seal does
not depend on executable lookup through `PATH`.

`sonar-coverage.json` inventories all tracked executable JS, TS and Python inputs.
The password and layout contract interfaces have no executable statements.
Consumer fixture files are test harnesses, with specific ownership reasons in
that policy. The build, coverage/release helper and real consumer runners remain
eligible executable code. CSS resources and declaration files remain real packed
exports and are validated by the installed-artifact check.

The normal artifact check performs a clean strict npm install, audits its full
resolved graph and imports every public export. The peer check exercises React
18.3.1 and 19.3.1 against Bootstrap 2.10.10, the supported minimum/current cohort.
The previous 2.10.0 minimum fails strict React 19 compilation because its
ThemeProvider declaration references the removed global JSX namespace; the peer
floor now requires the already-installed, React 19-compatible 2.10.10. Each disposable consumer is independently audited at all advisory
severities, typechecked and tested, including the bundled provider-context check.
These consumer audits complement the owning immutable lock audit; the latter
alone cannot establish the safety of advertised peer minimums.

The development lock uses one React 19 type graph. Public declarations keep
rendered children expressed as the consumer's `ReactNode` and DOM object refs as
their nullable `current` shape, so compiling with React 19 types does not expand
React 19-only node unions or ref generic variance into React 18 consumers. The
same packed presentation fixture renders the detail actions and attaches the
table-content ref under both supported React cohorts.

The shared policy requires raw overall/new line and condition counters, all active
code findings including Accepted, hotspot status and detailed dependency-risk
inventory. A passing provider gate or rounded coverage badge alone is insufficient.
Merge completion also requires fresh evidence for the actual merged default head.

Historical artifact provenance files continue to describe their original versions.
This change does not publish a package, repin a host or replace historical receipts.
