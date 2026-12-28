# Platform React composition

Use `MemberForm` from `@signalsafe/platform-react/members` with `section="personal"`, `"membership"` or `"all"`. Keep the draft in the host when switching steps. When the host dialog supplies the actions, pass `actions={null}` to avoid duplicate buttons.

The host controls transport, authorization and persistence. Platform React has no runtime dependency on Platform Core. See the [package guide](../README.md) for peer requirements and the [release notes](release-preparation.md) for earlier API changes.
