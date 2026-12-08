# ngx-i18n-routes workspace

Nx integrated monorepo for **[`ngx-i18n-routes`](packages/ngx-i18n-routes/README.md)** —
localized routing for Angular (URLs spelled per-language, e.g. `/users/detail/2` ↔
`/benutzer/details/2`, both resolving to the same component) with real-time,
history-safe address-bar hot-swapping on language change.

New here? [CONTRIBUTING.md](CONTRIBUTING.md) takes you from a clone to a green local run and through
a change. Changes between releases are in [CHANGELOG.md](CHANGELOG.md), and security reports go
through [SECURITY.md](SECURITY.md).

## Layout

```
packages/
└─ ngx-i18n-routes/   # the publishable, fully i18n-agnostic library
apps/
└─ test-app/          # static localized-routing demo — also the install check (see below)
tools/                # the checks CI runs on the built package (see the sections below)
```

- The **package** ships no i18n adapter and no route data. The consumer calls one
  factory — `createLocalizedRouting({ supportedLanguages, dictionary })` — which
  returns a bundle (`route()` for routes, `provide()` for `app.config`, and the
  typed accessors `injectLanguage()`, `injectLinks()` and `injectRouteState()`);
  the library owns the active-language value via the injectable
  `LocalizedLanguage` signal. Peer deps are `@angular/{common,core,router}` and
  `rxjs` only. See its [README](packages/ngx-i18n-routes/README.md) for the full
  API and usage.
- The **app** owns just its en/de dictionary + a one-line ngx-translate activator
  (`apps/test-app/src/app/core/i18n/localized-routing.ts`, `app.config.ts`).
  It is **static content only** — no forms, no auth, no guards — five feature
  areas (roles, users, groups, licensing, audit), each a localized list plus an
  `:id` detail page, so it concentrates on the routing/localization setup:
  localized feature-root + nested `detail` matchers, param pass-through
  (`/users/detail/42 ↔ /benutzer/details/42`), localized `routerLink` generation,
  deep-linking, and EN/DE hot-swap.

## The install check

`test-app` deliberately resolves `ngx-i18n-routes` from **node_modules**, not from a
source path alias — so building or serving the app genuinely verifies the published
artifact: the `exports` map, peer deps, and FESM output.

It is automatic. `build`, `serve` and `test` of `test-app` depend on the `install-lib`
target, which builds the library, packs it, and installs the tarball with
`npm install --no-save` ([tools/install-packed-lib.mjs](tools/install-packed-lib.mjs)).
There is nothing to run by hand — on a fresh clone, or after changing library code:

```bash
npm ci
nx serve test-app   # builds, packs and installs the library first
```

Because the install is unsaved, `package.json` and `package-lock.json` never reference a
locally built tarball, which is what keeps `npm ci` working on a fresh clone. Two things
follow from that:

- A plain `npm install` prunes the unsaved package. The next `nx build`, `serve` or `test`
  of `test-app` puts it back.
- The step is skipped when the installed copy already matches the build output. To run it
  on its own: `nx run test-app:install-lib`.

For inner-loop library development you can temporarily point a
`tsconfig.base.json` path alias (`"ngx-i18n-routes": ["packages/ngx-i18n-routes/src/index.ts"]`)
at the source — but do not commit it; node_modules resolution is the default on
purpose.

## Common commands

```bash
nx build ngx-i18n-routes   # build the library (ng-packagr → dist/packages/...)
nx test ngx-i18n-routes    # library unit tests (vitest)
nx test ngx-i18n-routes -c coverage  # the same, with coverage and its thresholds (CI runs this)
nx serve test-app          # run the demo at http://localhost:4200
nx build test-app          # production build (→ dist/apps/test-app)
nx test test-app           # app tests
nx e2e test-app            # browser tests of the built demo (Playwright, see below)
nx run-many -t lint,test,build  # lint, unit tests and builds of both projects
nx run ngx-i18n-routes:api-report         # check the public API against the committed report (CI runs it too)
nx run ngx-i18n-routes:api-report:update  # accept an intended change to the public API
nx run ngx-i18n-routes:package-check      # check the built package the way npm would publish it, and its size (CI runs it too)
node tools/compat/check.mjs 22            # check the built library on an Angular version (see below)
```

Try it: serve the app, deep-link `http://localhost:4200/benutzer/alle` — it
renders the Users list in German; switch EN ↔ DE in the header and watch the URL
re-spell in place (no reload, history preserved). Open a detail page
(`/benutzer/details/2`) and switch language to see the `2` pass straight through
the localized URL (`/users/detail/2`).

## The public API guard

Everything the library exports is a semver commitment. `packages/ngx-i18n-routes/src/index.ts` lists
each export by name, and [the API report](packages/ngx-i18n-routes/api-report/ngx-i18n-routes.api.md)
records the exported names and their signatures, generated from the built type definitions by
[tools/api-report.mjs](tools/api-report.mjs). CI fails when a build's surface differs from the
committed report, so a change to the public API always arrives as a reviewed diff of that file.

## The package check

`nx run ngx-i18n-routes:package-check` builds the library and looks at the result the way npm would
publish it:

- [publint](https://publint.dev) checks the manifest and that every file it points to is in the
  tarball.
- [Are the Types Wrong](https://arethetypeswrong.github.io) checks that TypeScript finds the type
  definitions under each way of resolving the package. One finding is expected and switched off:
  the package ships ES modules only, as every Angular library does, so `require()` cannot load it.

It then measures the package ([tools/bundle-size.mjs](tools/bundle-size.mjs)): the published file, and
what an application ships once it is minified and gzipped, in whole and for a part of the API. The run
fails when the whole package is over 6 kB minified and gzipped. The package README quotes these
figures in its Size section: when the budget has to move, correct them there too.

The fields npm shows on the package page (description, keywords, licence, repository) are in
`packages/ngx-i18n-routes/package.json`. `publishConfig` there makes a publish public and signed with
provenance, which only works from the release workflow on GitHub Actions.

## Tests that guard types and coverage

- **Types.** The test build type-checks the spec files, so the type tests in them
  (`expectTypeOf`, `// @ts-expect-error`) fail the test run like any other test. They cover the
  token names `routing.route()` accepts, the language union on the store, and what an annotated
  dictionary gives up.
- **Coverage.** `nx test ngx-i18n-routes -c coverage` measures coverage of the library (the test
  support in `src/testing` is left out) and fails below the thresholds in
  `packages/ngx-i18n-routes/project.json`. It writes an HTML report to `coverage/ngx-i18n-routes/`.
  Only code a test imports is measured: a new file that no test touches does not lower the figure.

## Browser tests

`nx e2e test-app` builds the demo for production, serves that build
([tools/serve-dist.mjs](tools/serve-dist.mjs)) and drives it in Chromium with Playwright. The tests
are in [apps/test-app/e2e](apps/test-app/e2e) and cover what a unit test cannot show:

- **The first paint.** A German deep link is German from the first thing on the screen, with the
  German translation file made slow on purpose. Every state the page goes through is recorded, so a
  flash of English fails the test.
- **A language switch.** The address is re-spelled with no reload, no new history entry and the same
  page component, and keyboard focus stays where it was.
- **Back and Forward** across a switch.
- **What is remembered.** A visit stores nothing, a switch is stored, and a stored choice wins over
  the language of the next link.

The first run needs Playwright's browser: `npx playwright install chromium`. To use the Chrome that
is already on your machine instead:

```bash
E2E_BROWSER_CHANNEL=chrome nx e2e test-app
```

Pass Playwright's own options after `--`, for example `nx e2e test-app -- --headed` or `-- --ui`.
The tests are named `*.e2e.ts` so that the unit-test runner leaves them alone, and they are
type-checked before they run.

## Angular versions

The package supports Angular 21.1 through 22: its peer dependencies say `>=21.1.0 <23.0.0`.

**The workspace itself develops on Angular 21**, and stays there for as long as 21 is supported.
Angular asks that a library is built with a version no newer than the apps that install it, because
the app's compiler finishes the compilation of the published code. Building on 22 would cut off every
Angular 21 app. The workspace builds on 21.2, a minor above the oldest version the range accepts: the
compatibility check below is what shows that the published build still works on 21.1.0. The Nx
version in use (22.7) supports Angular 19 to 21, so it fits; moving the workspace to Angular 22 would
need Nx 24 and TypeScript 6, and is a job for the release that drops Angular 21.

One more thing changes with that move. Angular 22 has a library builder of its own,
`@angular/build:library`, and reports the ng-packagr builder as deprecated. The new builder does not
read `ng-package.json`: it takes the entry point from an `exports` field in the library's source
`package.json` (`"exports": { ".": "./src/index.ts" }`). The compatibility check already builds the
library that way on Angular 22, so the source is known to build with it, and the package it produces
has the same files and the same `exports` as today's.

**The compatibility check** proves the range at both ends. `node tools/compat/check.mjs <version>`
sets up a throwaway Angular CLI workspace outside this repository with that Angular version and the
tools that belong to it, and then:

1. installs the packed library, where npm checks the peer dependencies;
2. builds [a small consumer app](tools/compat/fixture/app) against it for production, with the
   package's type definitions checked (`skipLibCheck` is off);
3. runs the consumer app's tests, each of them twice: in an app without zone.js and in one that
   keeps zone.js for change detection;
4. runs the library's own unit tests, compiled from source by that Angular version;
5. builds the library from source with that version's library builder: ng-packagr on Angular 21, and
   `@angular/build:library` where the version has it (Angular 22).

CI runs it on every pull request for `21.1.0`, the oldest version the range accepts, and for `22`,
the newest release of the newest major. To run it yourself, build the library first:

```bash
nx build ngx-i18n-routes
node tools/compat/check.mjs 21.1.0
node tools/compat/check.mjs 22
```

It needs npm 11.6 or newer, which Node 24.8 and later ship. Older versions, including every npm 10
(the one Node 22 ships), crash while resolving a new install of vitest 4.1, with or without this
package. That is why the CI job runs the check on Node 24. The workspace's own `npm ci` is not
affected, because it installs from the lockfile.

When the range changes, change it in `packages/ngx-i18n-routes/package.json`, in the matrix in
`.github/workflows/ci.yml`, and in the table in the package's README.
