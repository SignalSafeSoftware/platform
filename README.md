# platform-core

[![Build](https://github.com/SignalSafeSoftware/platform-core/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/SignalSafeSoftware/platform-core/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@signalsafe/platform-core?logo=npm)](https://www.npmjs.com/package/@signalsafe/platform-core)
[![npm downloads per month](https://img.shields.io/npm/dm/@signalsafe/platform-core?label=downloads%2Fmonth)](https://www.npmjs.com/package/@signalsafe/platform-core)
[![PyPI version](https://img.shields.io/pypi/v/signalsafe-platform-core?logo=pypi)](https://pypi.org/project/signalsafe-platform-core/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/SignalSafeSoftware/platform-core/blob/main/LICENSE)

Python 0.6.0 owns Person-centric identity and department contracts/persistence. The independently versioned TypeScript 0.1.3 release owns portable platform values/helpers. See [current package state](docs/current-state-summary.md), [Python ownership and retirements](python/docs/README.md), and [TypeScript exports](typescript/docs/README.md).

Hosts supply their model registry, trusted customer database, credentials, authorization, notification/assignment workflows, API contracts and transaction boundary. Independent staff User and retained SignupInvitation mappings remain; the superseded separate customer Profile/signup services are removed without aliases.

[Candidate and historical documentation](docs/README.md) distinguishes current source from dated release receipts. Local sealed artifacts support explicit review without changing host registry defaults. Maintained code lives under each language folder; no publication, deployment or push is implied.
