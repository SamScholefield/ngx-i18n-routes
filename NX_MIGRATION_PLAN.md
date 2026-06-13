# Nx Migration Plan — `ngx-i18n-routes`

> Status: **COMPLETE** (2026-06-12, branch `feat/nx-migration`). All parts executed and verified:
> lib builds + 23 unit tests green, tarball install check green, German deep link renders in
> German with EN↔DE URL hot-swap confirmed in a real browser. `main` was left untouched (the
> aborted `af39f90` is already on origin); the clean history lives on the feature branch.
>
> Addendum (2026-06-13): the demo app was subsequently simplified to **static content only** —
> auth/login, all guards, and the CRUD forms were removed and the feature set replaced with
> roles/users/groups/licensing/audit (each a static list + `:id` detail).
>
> Addendum (2026-06-13): the **library API was then simplified** to a single
> `createLocalizedRouting({ supportedLanguages, dictionary })` bundle (`route()` + `provide()`),
> a one-line functional activator, and a library-owned `LocalizedLanguage` signal. The old
> `provideLocalizedRouting`/`LanguageProvider` port was removed (clean break); the consumer now
> writes only a dictionary + a one-line adapter.

## Context

`ngx-i18n-routes` is currently a single Angular 21.1 standalone app — a proof-of-concept for
**localized routing** (URLs spelled per-language, e.g. `/users/create` ↔ `/benutzer/erstellen`,
both resolving to the same component). The genuinely reusable code lives in
`src/app/localized-routing/`; the rest of `src/app/` is a demo that consumes it via relative imports.

The goal is to restructure into an **Nx integrated monorepo** so the `localized-routing` code ships
as a **publishable npm package** (`ngx-i18n-routes`, unscoped), with a **single app** — the existing
PoC itself — that consumes the package and serves as the install check (the demo app **is** the
test app; there is no separate minimal app).

**Decisions locked in (from review):**
1. **Inject config** — the route dictionary, supported languages, and default language become
   consumer-provided configuration (not hardcoded in the package). This is the core refactor that
   makes the package genuinely reusable.
2. **Fully i18n-agnostic package** — the library ships **no i18n adapter**. It exposes only the
   `LanguageProvider` port (interface) + `LANGUAGE_PROVIDER` token; the **consumer** writes an adapter
   implementing that interface to wire in their own i18n library (ngx-translate, Transloco, etc.) and
   passes it to `provideLocalizedRouting`. The package depends on **no** i18n library — no
   `@ngx-translate/core`, no secondary entry point. The existing `NgxTranslateLanguageProvider` becomes
   consumer code (lives in the app, not the package).
3. **One app = `apps/test-app`** — the existing full PoC becomes the single consumer app. It both
   demonstrates the library (nested routes, guards, real ngx-translate wiring) and is the app used to
   check installation. No separate stripped-down app.
4. **Tarball install** (`npm pack` → install `.tgz`) is how the app verifies installation: it resolves
   `ngx-i18n-routes` from `node_modules` (the packed tarball), not from a source path alias.
5. **Package name:** `ngx-i18n-routes` (unscoped).

**Tooling:** Nx (global 22.6.3; supports Angular 21 since Nx 22.3). Angular 21 + Nx default to
Vitest, matching the PoC's existing vitest 4 + jsdom setup. The `angular-developer` skill and the
Angular CLI MCP (`npx @angular/cli mcp`) are available for Angular-specific guidance.

---

## Preflight — clean up the aborted first attempt

A non-interactive `npx nx@22.6.3 init` was started and **did not complete cleanly**. Current side
effects on the repo (on branch `main`, remote `github.com/SamScholefield/ngx-i18n-routes`):

- It created commit **`af39f90 "init commit"`** on `main`, which bundled together (a) all the
  previously-**untracked** PoC work (`localized-routing/`, `core/`, `features/`, etc.) and (b) Nx
  devDependencies it added to `package.json`.
- `package.json` now lists `nx`, `@nx/angular`, `@nx/workspace` at **`22.7.5`** (newer than the global
  `22.6.3`) plus extra `@angular-devkit/*` / `@schematics/angular` devDeps.
- The dependency install **failed** (`ERESOLVE`: `@angular/compiler@21.2.15` vs
  `@angular/compiler-cli@21.2.17`), so **`nx` is not installed** and **no `nx.json` exists**.
- A full backup tarball exists at `/Users/sam.scholefield/_DEV/ngx-i18n-routes-backup-pre-nx.tgz`.

**Recommended reset before the real run** (your call — these rewrite the auto-commit):
1. Preserve the genuine WIP but drop the Nx package.json edits: `git reset --soft 2854c49` (un-commits
   `af39f90`, keeping all files staged), then unstage/restore `package.json` to the pre-init version,
   then make one clean WIP commit on a **feature branch** (`git switch -c feat/nx-migration`).
2. Alternatively `git reset --hard 2854c49` and re-extract the WIP from the backup tarball.

Either way: **do the migration on `feat/nx-migration`, not `main`**, because `nx init` auto-commits.

---

## Lessons baked into the steps below (from the failed attempt)

- **Pin one Nx version everywhere.** `nx init` pulled `22.7.5` while the global CLI is `22.6.3`. Pick
  one (latest `22.7.5` is fine) and ensure `nx` + every `@nx/*` match exactly. Invoke the pinned
  binary: `npx nx@22.7.5 init …`.
- **Resolve the Angular patch conflict up front.** The install died on `@angular/compiler` 21.2.15 vs
  `compiler-cli` 21.2.17. Before/with init, align all `@angular/*` to the same patch (e.g. run
  `npm install @angular/cli@latest @angular/build@latest …` to refresh, or add an `overrides` block /
  install with `--legacy-peer-deps`). Confirm a plain `npm install` succeeds **before** running any
  `nx g` generators.
- **`nx init` is non-interactive-hostile and auto-commits** — run it on the feature branch, then
  inspect `git show` before continuing.

---

## Target layout

```
ngx-i18n-routes/                      # repo root (becomes Nx workspace, private)
├─ nx.json, tsconfig.base.json        # created by `nx init`; path aliases in base
├─ packages/
│  └─ ngx-i18n-routes/                # PUBLISHABLE library — i18n-AGNOSTIC, single entry point
│     ├─ src/index.ts                 # the only barrel (exports the port, NOT any adapter)
│     ├─ src/lib/                      # matcher, pipe, url builder/service, detection,
│     │                                #   language-provider (port), providers, config token + types
│     ├─ ng-package.json, package.json (name=ngx-i18n-routes, peerDeps = @angular/* + rxjs only)
│     ├─ project.json
│     └─ tsconfig.lib.json / .spec.json
├─ apps/
│  └─ test-app/                       # the existing full PoC — owns its ngx-translate adapter;
│                                      #   consumes ngx-i18n-routes from node_modules (install check)
└─ dist/packages/ngx-i18n-routes/     # ng-packagr output (FESM2022 + types)
```

Consumers import everything from one path and supply their own adapter:
```ts
import { provideLocalizedRouting, LocalizedRoutePipe, createLocalizedSegmentMatcher,
         LanguageProvider, LANGUAGE_PROVIDER } from 'ngx-i18n-routes';
// MyTranslateAdapter implements LanguageProvider — it lives in the consumer's app, not the package.
provideLocalizedRouting(MyTranslateAdapter, config);
```

---

## Part A — Nx workspace (structural)

0. **Preflight** (above): reset the aborted init, get onto `feat/nx-migration`, confirm `npm install`
   is green with aligned Angular patches and a single pinned Nx version.
1. **`nx init` in place** (preserves git history + the working Angular build). Choose `build` and
   `test` as cacheable; accept `@nx/angular`; decline Nx Cloud. Verify with `nx report` that `nx` and
   every `@nx/*` share one version (single-version policy — never let them drift).
2. **Generate the publishable lib shell** (single entry point, no adapter):
   ```
   nx g @nx/angular:library ngx-i18n-routes \
     --directory=packages/ngx-i18n-routes --publishable --importPath=ngx-i18n-routes \
     --standalone --skipModule --unitTestRunner=vitest --style=scss --prefix=lrt
   ```
3. **Convert the existing app → `apps/test-app`** (`nx g @nx/workspace:move --project=<current> --destination=apps/test-app`, then rename the project to `test-app`). This single app is both the demo and the install check.

## Part B — Move library source

Move `src/app/localized-routing/` into the lib — **core only, no adapter**:
- All core files → `packages/ngx-i18n-routes/src/lib/` (matcher, pipe, url-builder, url.service,
  language-detection, `language-provider.ts` (the port + token), providers, plus the new config
  token/types). `src/index.ts` exports all of these.
- `adapters/ngx-translate-language-provider.ts` does **not** go into the package. It stays in
  **`apps/test-app`** as consumer code (alongside the existing app-level `AppLanguageProvider`). The
  package exports the `LanguageProvider` interface + `LANGUAGE_PROVIDER` token so the app implements
  its adapter against them.

## Part C — Config-injection refactor (the core change)

Today `route-segment-dictionary.ts` mixes **app data** (`SUPPORTED_LANGUAGES=['en','de']`,
`DEFAULT_LANGUAGE`, `ROUTE_SEGMENT_DICTIONARY` of PoC tokens) with **generic helpers**. The lib core
imports the module-level constants directly. Split data from behaviour:

- **Define a config contract** in the lib: `LocalizedRoutingConfig` =
  `{ supportedLanguages: readonly string[]; defaultLanguage: string; dictionary: RouteSegmentDictionary }`,
  plus a `LOCALIZED_ROUTING_CONFIG` `InjectionToken`. The dictionary type stays generic
  (`Record<string, Record<Lang, string>>`); the consumer owns the concrete tokens/spellings.
- **Make the helpers take config explicitly** instead of closing over the module const:
  `translateSegment`, `getAcceptedSpellings`, `isRouteSegmentToken`, `listRouteSegmentTokens`,
  `normalizeLanguage`, `detectLanguageFromUrl` → accept the dictionary/config as a parameter.
- **Rewire each call site by its execution context:**
  - **DI context (can `inject(LOCALIZED_ROUTING_CONFIG)`):** `LocalizedRoutePipe`
    (`localized-route.pipe.ts:65`), `LocalizedUrlService` / `localized-url-builder.ts`
    (`localized-url-builder.ts:78`), and the `provideAppInitializer` body in
    `localized-routing.providers.ts:82`.
  - **NOT in DI context — route matchers** (`app.routes.ts` etc.):
    `createLocalizedSegmentMatcher` is called at module-eval time when defining routes, so it
    **cannot** use `inject()`. Change its signature to take the dictionary explicitly:
    `createLocalizedSegmentMatcher(token, dictionary)` (`localized-route-matcher.ts:57`). The consumer
    passes its own dictionary const. (Optionally provide a small `createLocalizedRouting(config)`
    factory that returns a pre-bound `matcher(token)` to avoid repeating the dictionary arg.)
- **`provideLocalizedRouting(adapter)` → `provideLocalizedRouting(adapter, config)`** — binds the
  config to `LOCALIZED_ROUTING_CONFIG` (via `makeEnvironmentProviders`) and uses
  `config.supportedLanguages` / `config.defaultLanguage` where it currently reads the constants.
- The concrete en/de dictionary (`ROUTE_SEGMENT_DICTIONARY` + the `SupportedLanguage` union) moves
  **out of the lib into the consumer** (`apps/test-app` owns its dictionary).

## Part D — Packaging

- **Lib `package.json`:** `name: "ngx-i18n-routes"`, `sideEffects: false`,
  **peerDependencies** `@angular/{core,common,router}` `^21.1.0` and `rxjs ^7.8.0` only (so the
  consumer's Angular is used — no duplicate). `tslib` stays a real dependency. **No i18n library
  anywhere** — no `@ngx-translate/core`, no `@ngx-translate/http-loader`. The package is fully
  agnostic, which is the point.
- Single entry point — ng-packagr auto-generates the dist `exports` map with just `.`; don't
  hand-write it.
- **Watch:** the PoC root tsconfig sets `"module": "preserve"`, which ng-packagr dislikes for library
  builds. Let the generator own `tsconfig.lib.json`; if ng-packagr complains, set the lib's `module`
  to `es2022` explicitly rather than inheriting `preserve`. Apps keep `preserve`.

## Part E — Wire the single app (`apps/test-app`)

- Rewire its ~13 import sites (in `core/`, `features/`, `app.config.ts`, `app.routes.ts`) from
  `../../localized-routing` to the package name `ngx-i18n-routes`.
- The app owns its i18n adapters as consumer code: `NgxTranslateLanguageProvider` (moved out of the
  package) and the existing app-level `AppLanguageProvider` (`app-language.provider.ts`) — each
  implements the package's `LanguageProvider` port.
- Define the app's own en/de dictionary const (the tokens lifted out of the package in Part C) and
  pass it to `provideLocalizedRouting(adapter, config)` and to the `createLocalizedSegmentMatcher`
  calls in the route files.
- **Package resolution = the install check.** The app resolves `ngx-i18n-routes` from `node_modules`
  (the packed tarball), **not** a source path alias — that's what makes building/serving the app a
  genuine install verification. For inner-loop library development, you can temporarily point a
  `tsconfig.base.json` path alias at the lib source, but the committed default is node_modules
  resolution so the app always exercises the real published artifact.

---

## Verification

1. **Lib builds:** `nx build ngx-i18n-routes` → green; no ng-packagr peer-dep or `module` warnings.
   Confirm `dist/packages/ngx-i18n-routes/package.json` declares only `@angular/*` + `rxjs` peers and
   has a single `.` entry in `exports`.
2. **Tarball install + app parity (the headline check):**
   ```
   nx build ngx-i18n-routes
   cd dist/packages/ngx-i18n-routes && npm pack && cd -
   npm install ./dist/packages/ngx-i18n-routes/ngx-i18n-routes-0.0.1.tgz
   nx build test-app && nx serve test-app
   ```
   Green build + working localized routing in `test-app` (switch en↔de, deep-link a German URL renders
   in German, links re-spell) = the package installs, the `exports` map and peer deps resolve from
   `node_modules`, and the app's own adapter wires into the package's `LanguageProvider` port with no
   i18n library pulled in by the package. (Use the Angular CLI MCP `devserver.start` / Claude Preview
   to load the page and confirm a `/benutzer/...` URL renders.)
3. **Lib unit tests:** `nx test ngx-i18n-routes` — the moved `route-segment-dictionary` / matcher /
   pipe specs pass against the new config-injected API.

## Risks / notes

- **Nx single-version policy:** keep `nx` and all `@nx/*` on one version; verify with `nx report`.
- **Angular patch alignment:** keep every `@angular/*` on the same patch or the ng-packagr / `@nx/angular`
  install hits `ERESOLVE` (this is what broke the first attempt).
- **`"module": "preserve"` × ng-packagr** (Part D) — likely friction point; fix at the lib tsconfig.
- **Resolution must hit `node_modules`, not source:** for the single app to be a real install check,
  do **not** add a committed `tsconfig.base.json` path alias for `ngx-i18n-routes` — let it resolve
  the installed tarball. (A temporary alias is fine for inner-loop lib dev, but isn't the default.)
- **`nx init` auto-commits** — always run it on a feature branch.
- The Part C refactor changes the lib's **public API** (`provideLocalizedRouting` signature, matcher
  signature, dictionary now consumer-owned) — this is intended and is what makes the package reusable.
