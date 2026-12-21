# platform-react 0.3.2: shared provider context

The corrective patch `@signalsafe/platform-react@0.3.2` supersedes 0.3.1. Release source is bound by immutable [`ts-v0.3.2`](https://github.com/SignalSafeSoftware/platform-react/tree/ts-v0.3.2) and the existing Node 22/24-gated publisher; actual [registry metadata](https://registry.npmjs.org/@signalsafe/platform-react/0.3.2) and complete archive parity must be verified before adoption. Earlier immutable releases are not moved or overwritten.

## Two distinct defects

A normal React 18 production consumer using public 0.3.1, Bootstrap 2.10.10 and Vite 6.4.4 reproduced a reusable-package context defect with no aliases. A host ThemeProvider changed its own label/control prefixes to `provider-label`/`provider-control`, while portable form fields retained `form-label`/`form-control`. The CJS components and normal ESM host loaded separate Bootstrap contexts. Default rendering did not detect this regression.

Separately, DeliveryPlus explicitly aliased Bootstrap to the ESM barrel filename. Its prefix alias transformed component imports into nonexistent paths under `esm/index.js/cjs/...`. The host correction points its existing hoisted dependency alias at the package directory. That correction is independently tested and does not replace the reusable-package provider fix.

## Package-owned resolution

The private `#bootstrap/*` package import map selects `react-bootstrap/cjs/*.js` for native Node and `react-bootstrap/esm/*.js` for normal browser resolution. Both are genuine shipped Bootstrap component files. One authored form implementation uses the selected component's default normalization; no host import, component copy, generic interop wrapper, new public export, dependency override or second provider/theme is introduced.

[Node subpath imports](https://nodejs.org/download/release/latest-jod/docs/api/packages.html#subpath-imports) support private conditional mappings to external packages. [Vite's client conditions](https://vite.dev/config/shared-options.html#resolve-conditions) select the normal browser branch. The selected builds match normal native Node and browser peer resolution. This is verified behavior for the named native/client contexts, not a claim about every custom resolver or SSR configuration.

Strict TypeScript 7 NodeNext checks and `skipLibCheck: false` remain unchanged. All four emitted public declarations and peer ranges are preserved. The unrelated full Bootstrap barrel Navbar/Tabs declaration conflicts remain outside the actual form dependency graph; this does not patch them upstream.

## Regression and acceptance

The existing packed React 18.3.1/19.3.1 consumer gate retains fresh strict-peer installs, one React runtime, strict types, native UI behaviors and full-width identities. It now checks a native Bootstrap provider and builds an actual normal Vite 8.3.8 client-target production bundle. That bundle is executed in jsdom to verify shared label/control/button/card/alert/select context for every form. Browser-renderer MessageChannels are closed explicitly and the bundler runs in its own fixture process, preserving the parent's install environment. This gate remains in both owning Node 22/24 CI jobs before publication.

The real-browser reproduction and candidate check use normal public/private-packed consumers without host aliases. Actual-browser checks, Node matrices, published archive/source provenance and final DeliveryPlus local deployment are recorded in the release acceptance evidence. No broad claim of all-provider compatibility is inferred from default rendering alone.

DeliveryPlus is the affected maintained consumer. PhoneMe and Adventure Stories do not declare this package and need no adoption or deployment. The final exact registry pin and retained verified-archive evidence must identify 0.3.2. Existing local frontend deployment and focused form/provider checks follow archive verification; API/database/mail services stay untouched. RuleAtlas remains excluded.
