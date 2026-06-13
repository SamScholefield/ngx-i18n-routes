# ngx-i18n-routes workspace

Nx integrated monorepo for **[`ngx-i18n-routes`](packages/ngx-i18n-routes/README.md)** —
localized routing for Angular (URLs spelled per-language, e.g. `/users/detail/2` ↔
`/benutzer/details/2`, both resolving to the same component) with real-time,
history-safe address-bar hot-swapping on language change.

## Layout

```
packages/
└─ ngx-i18n-routes/   # the publishable, fully i18n-agnostic library
apps/
└─ test-app/          # static localized-routing demo — also the install check (see below)
```

- The **package** ships no i18n adapter and no route data. The consumer calls one
  factory — `createLocalizedRouting({ supportedLanguages, dictionary })` — which
  returns a bundle (`route()` for routes, `provide()` for `app.config`); the
  library owns the active-language value via the injectable `LocalizedLanguage`
  signal. Peer deps are `@angular/{common,core,router}` and `rxjs` only. See its
  [README](packages/ngx-i18n-routes/README.md) for the full API and usage.
- The **app** owns just its en/de dictionary + a one-line ngx-translate activator
  (`apps/test-app/src/app/core/i18n/localized-routing.ts`, `app.config.ts`).
  It is **static content only** — no forms, no auth, no guards — five feature
  areas (roles, users, groups, licensing, audit), each a localized list plus an
  `:id` detail page, so it concentrates on the routing/localization setup:
  localized feature-root + nested `detail` matchers, param pass-through
  (`/users/detail/42 ↔ /benutzer/details/42`), localized `routerLink` generation,
  deep-linking, and EN/DE hot-swap.

## The install check

`test-app` deliberately resolves `ngx-i18n-routes` from **node_modules** (a
packed tarball installed via a `file:` dependency), not from a source path
alias — so building/serving the app genuinely verifies the published artifact:
the `exports` map, peer deps, and FESM output.

After changing library code, refresh the installed tarball:

```bash
nx build ngx-i18n-routes
(cd dist/packages/ngx-i18n-routes && npm pack)
npm install ./dist/packages/ngx-i18n-routes/ngx-i18n-routes-0.0.1.tgz
```

Note: a fresh clone must run these once before `nx build test-app`, because the
tarball lives under the gitignored `dist/`.

For inner-loop library development you can temporarily point a
`tsconfig.base.json` path alias (`"ngx-i18n-routes": ["packages/ngx-i18n-routes/src/index.ts"]`)
at the source — but do not commit it; node_modules resolution is the default on
purpose.

## Common commands

```bash
nx build ngx-i18n-routes   # build the library (ng-packagr → dist/packages/...)
nx test ngx-i18n-routes    # library unit tests (vitest)
nx serve test-app          # run the demo at http://localhost:4200
nx build test-app          # production build (→ dist/apps/test-app)
nx test test-app           # app tests
nx run-many -t build,test  # everything
```

Try it: serve the app, deep-link `http://localhost:4200/benutzer/alle` — it
renders the Users list in German; switch EN ↔ DE in the header and watch the URL
re-spell in place (no reload, history preserved). Open a detail page
(`/benutzer/details/2`) and switch language to see the `2` pass straight through
the localized URL (`/users/detail/2`).
