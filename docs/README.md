# platform-core documentation

Python 0.4.0 is the locally implemented Company-free release approved on 2026-10-21. See
[Python models and services](../python/docs/README.md) for the new API and its adoption gate.
Existing hosts retain their prior compatible wheels until tenant-bound sessions and auth are
ready. [Current-state summary](current-state-summary.md) distinguishes the new source from
the prior adopted artifacts. TypeScript remains independently versioned at 0.1.0.

- [TypeScript documentation](../typescript/docs/README.md)
- [Release procedure](../RELEASING.md)

Services compose repositories on a caller-owned session. Domain code does not choose
databases, verify tokens, authorize host roles or serialize HTTP responses.

Current versions, registry evidence and open dependency limits: [2026-11-15 reconciliation](release-reconciliation-2026-11-15.md).
