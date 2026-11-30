# @signalsafe/platform-react

[![Build](https://github.com/SignalSafeSoftware/platform-react/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/SignalSafeSoftware/platform-react/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@signalsafe/platform-react?logo=npm)](https://www.npmjs.com/package/@signalsafe/platform-react)
[![npm downloads per month](https://img.shields.io/npm/dm/@signalsafe/platform-react?label=downloads%2Fmonth)](https://www.npmjs.com/package/@signalsafe/platform-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/SignalSafeSoftware/platform-react/blob/main/LICENSE)

Version 0.4.0 owns controlled account/invitation/department fields
and reusable application presentation. Hosts own routing, API contracts, permissions,
provider state, transactions and save/recovery workflows. It has no learning-domain dependency.

Use direct owning exports: `/AccountFormFields`, `/members`, `/departments`, and
value-only `/passwords`. Generic tables, row actions, property/history panels, dialog/footer
controls, form steps, focus/breadcrumb hooks and their CSS use explicit module subpaths.
Table presentation composes `@signalsafe/data-table` with an instance-owned, ephemeral
React Query client. Hosts supply server reads and optional query-preference sessions;
unmount clears cached rows. Sorting and filtering remain server-owned.

`AccountFormFields` renders declared limits, autocomplete, labels and accessible errors,
and focuses the first invalid field after host validation completes. The host owns the
form, password policy, submit/cancel actions and persistence.

`MemberForm.section` is `personal`, `membership` or `all`; the host keeps the draft
while changing steps. `actions={null}` removes package buttons when a dialog footer owns
actions; a React node supplies custom actions. Optional title/department help is host-owned.
No caller should hide internal controls with CSS selectors. Supported modes are `create`
and `edit-invite`; active account editing uses host-controlled account/member fields.

This intentional 0.4 retirement removes `/profiles`, ProfileFormSection, PasswordFormSection,
and the unused `edit-user` mode without aliases. Profile values remain in
`@signalsafe/platform-core/profiles`; PasswordFormValues remains in `/passwords`.
The release requires the separately qualified data-table 0.1.9
for React 19 support. Registry-only installation/adoption follows dependency publication;
local review uses exact sealed archives and does not repin DeliveryPlus installations.

Run strict types, lint, formatting, unchanged 100% coverage, clean build, packed-artifact
checks and strict React 18/19 peer consumers. DeliveryPlus validates the actual account,
invitation and department integrations separately. Publication was authorized on 2026-11-29; matching release workflows and verified registry archives establish availability. No deployment is included.
