# platform-react development

Preserve uncommitted work. Do not commit, push, tag, publish or deploy without explicit user authorization.
Read docs/README.md for boundaries and host adoption. Keep strict types and linting; no unsafe casts, type/lint suppressions, aliases for retired APIs, or hidden host imports.
Use servicePhilosophy for Python service foundations and sqlPhilosophy for typed repositories; domain logic belongs here, not in copies of those frameworks. Hosts provide mapped models, authorization, transactions, repository/service subclasses and factories. Preserve established IDs, tables, ordering and error envelopes.
TypeScript source, docs, tests and outputs live in typescript/. Python implementations, when present, live in python/src, python/docs, python/tests and python/dist. UI packages contain no Python placeholder implementation.
Run TypeScript typecheck, lint, format checks, tests, build and publish dry-run. For core packages run Python Ruff, strict mypy, tests, build and wheel validation. Verify installed artifacts and real host integration after repinning. UI changes need accessibility and host validation. Relevant persistence/authentication changes require independent review and disposable-database verification.
Local .codex/skills contains general engineering skills and agents/openai.yaml metadata. Package-specific commands in this file and current workflows supersede copied assessment/TreeSpec instructions; use those compatibility skills only for changes to their actual contracts.
