# ngx-i18n-routes — localized routing for Angular (any runtime i18n library)

Real-time, in-place translation of URL path segments when the language changes —
no page reload, no navigation, history-safe. `/users/detail/2` and
`/benutzer/details/2` resolve to the same route, and the address bar hot-swaps to
the active language on the fly.

**Fully i18n-library-agnostic** — the package depends on no i18n library. You
supply a tiny config object (supported languages + a dictionary) and a **one-line
activator** that bridges your i18n library (ngx-translate, Transloco, or your
own). The library owns the active-language *value* (a synchronous signal); it
never owns your i18n *setup* (loaders, fallback, translation files stay yours).

This package is hand-rolled on purpose: `@gilsdav/ngx-translate-router` is
deprecated, and Angular's built-in `$localize` route localization is build-time
(one bundle per locale), so it cannot hot-swap at runtime.

## Requirements

- Angular 21, standalone bootstrap (`provideRouter`).
- **`withComponentInputBinding()` enabled** — so route params reach component inputs.
- A runtime i18n library (ngx-translate, Transloco, or your own) already configured.
- Peer deps: `@angular/{common,core,router}`, `rxjs`. **No** i18n dependency.

---

## Quick start

### 1. Declare the config — the whole setup surface

```ts
// core/i18n/localized-routing.ts
import { createLocalizedRouting, RouteSegmentDictionary } from 'ngx-i18n-routes';

export type SupportedLanguage = 'en' | 'de';

const dictionary = {
  users:  { en: 'users',  de: 'benutzer' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<SupportedLanguage>;

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
  // defaultLanguage?  → defaults to supportedLanguages[0] ('en')
  // persistence?      → defaults to { key: 'ngx-i18n-routes:lang' }
  // syncDocumentLang? → defaults to true (keeps <html lang> in sync)
});
```

> Pass the dictionary **inline** (or `satisfies`-typed, as above) — never annotate
> it `const dictionary: RouteSegmentDictionary = …`, which would widen the keys to
> `string` and break `routing.route()`'s type-safe token names.

### 2. Provide it — the entire adapter is one line

```ts
// app.config.ts
import { inject } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { routing } from './core/i18n/localized-routing';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideTranslateService({ fallbackLang: 'en', loader: /* … */ }),
    routing.provide(() => {
      const translate = inject(TranslateService);
      return (language) => translate.use(language); // ← the whole adapter
    }),
  ],
};
```

### 3. Declare routes — name each token **once**

```ts
// app.routes.ts
import { routing } from './core/i18n/localized-routing';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'users' },
  routing.route('users', {
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'list' },
      routing.route('list',   { loadComponent: () => import('./users-list').then(m => m.UsersList) }),
      routing.route('detail', {
        children: [
          { path: ':id', loadComponent: () => import('./users-detail').then(m => m.UsersDetail) },
        ],
      }),
    ],
  }),
  { path: '**', loadComponent: () => import('./not-found').then(m => m.NotFound) },
];
```

`routing.route(token, route?)` derives both the URL matcher *and* the `i18nToken`
data tag from the single token, and preserves any `data`/`children`/`loadComponent`/
`loadChildren` you pass. Plain routes (the `''` redirect, the `:id` param level, the
`**` fallback) stay as ordinary route objects — only translatable word levels are
wrapped.

### 4. Read/switch the language anywhere

```ts
import { LocalizedLanguage } from 'ngx-i18n-routes';

export class LanguageSwitcher {
  protected readonly language = inject(LocalizedLanguage);
  // language.current()  → 'en' | 'de'   (synchronous signal)
  // language.supported  → readonly string[]
  // language.set('de')  → switch (re-spells URLs + activates ngx-translate)
}
```

```html
@for (lang of language.supported; track lang) {
  <button [class.active]="language.current() === lang" (click)="language.set(lang)">
    {{ lang.toUpperCase() }}
  </button>
}
```

---

## Config reference

`createLocalizedRouting(setup)` — `setup` is:

| field | required | default | meaning |
|---|---|---|---|
| `supportedLanguages` | ✅ | — | Every language the app can render routes in. |
| `dictionary` | ✅ | — | Token → per-language spelling. One token per path level; params pass through (never listed). |
| `defaultLanguage` | — | `supportedLanguages[0]` | Used when none can be detected from the entry URL. |
| `persistence` | — | `{ key: 'ngx-i18n-routes:lang' }` | `false` to disable; otherwise the active language is stored in `localStorage`. A stored choice wins over the URL. |
| `syncDocumentLang` | — | `true` | Keep `<html lang>` in sync with the active language. |

Returns a bundle: `routing.config` (resolved), `routing.route(token, route?)`,
`routing.provide(activatorFactory)`.

---

## Writing the activator adapter

The "adapter" is a **factory** that returns a one-line `LanguageActivator` —
`(language) => void`. It runs in an injection context, so it can `inject()` your
i18n service. It is **push-only**: the library owns the active language and calls
your activator to make the text follow. The library normalizes the language for
you, so the activator never needs the config.

**ngx-translate**

```ts
routing.provide(() => {
  const translate = inject(TranslateService);
  return (language) => translate.use(language);
});
```

**Transloco**

```ts
routing.provide(() => {
  const transloco = inject(TranslocoService);
  return (language) => transloco.setActiveLang(language);
});
```

**Custom / no i18n library** (e.g. you keep translations in a signal store)

```ts
routing.provide(() => {
  const i18n = inject(MyTranslationStore);
  return (language) => i18n.activate(language);
});
```

If your i18n library needs one-time setup (registering available languages, a
fallback), do it in the factory body before returning the activator:

```ts
routing.provide(() => {
  const translate = inject(TranslateService);
  translate.addLangs(['en', 'de']);
  return (language) => translate.use(language);
});
```

---

## Links in templates — `LocalizedRoutePipe`

Because localized levels use custom matchers (not `path` strings), the router
can't generate localized links itself. The `localizedRoute` pipe translates the
canonical tokens you pass and leaves parameter values untouched:

```html
<a [routerLink]="['users', 'detail', userId()] | localizedRoute">Open</a>
<!-- en: /users/detail/42    de: /benutzer/details/42   (42 passes through) -->
```

The pipe is intentionally **impure** so links re-render on a language change
(a pure pipe would memoize on the unchanged input array and go stale). The work
per call is a tiny array map.

---

## `LocalizedLanguage` service

The library-owned source of truth for the active language. Inject it anywhere.

| member | type | notes |
|---|---|---|
| `current` | `Signal<string>` | The active language. Synchronous — reads never lag. |
| `supported` | `readonly string[]` | From your config. |
| `set(language)` | `(language: string) => void` | Switch language. Updates the signal synchronously (URLs/links re-spell immediately), persists, then activates your i18n library, then emits `changes`. Unknown languages normalize to the default. |
| `changes` | `Observable<string>` | Emits on every user-driven `set()` (never on the boot-time seed). |

**Single entry point.** Route every language change through `set()`. The library
is the dial; your i18n library follows it via the activator. Calling
`translate.use()` directly bypasses the dial and can desync the URL from the text.

---

## How it behaves

- **Deep-linking & detection.** At startup the library detects the language from
  the entry URL (`/benutzer/alle` → German) and activates it before first paint —
  no boot-in-default-then-flash. A persisted choice (if any) wins over the URL.
- **Hot-swap.** Switching language rewrites the address bar in place via
  `Location.replaceState` — no navigation, no guard/resolver re-run, no component
  teardown, history preserved. Links and `<html lang>` update live.
- **Param pass-through.** Matchers sit only on word levels; keep params on their
  own `:id` level so `42` flows through untouched and component input binding
  still populates it.
- **Persistence.** The active language is stored in `localStorage` (unless
  `persistence: false`); a stored choice wins over the URL on the next visit.
- **SSR.** `localStorage`, `window`, and `<html lang>` are all guarded by
  `isPlatformBrowser`; on the server the entry language falls back to the default.
- **Accessibility.** `<html lang>` is kept in sync automatically (assistive tech
  pronounces translated content correctly). Because the hot-swap leaves
  `Router.url` stale, derive any "active nav" state from the matched route
  (e.g. a route `data` token) rather than `routerLinkActive`, and announce route /
  language changes via a polite live region — see `apps/test-app` for a worked
  example (the `LocalizedRouteAnnouncer`).

---

## Zoned & zoneless

The library works unchanged in **both** zone-based and **zoneless**
(`provideZonelessChangeDetection()`) apps — the setup is identical either way. It carries no `NgZone`
dependency and drives every update through zone-independent mechanisms: the active language is a
**signal** (`LocalizedLanguage.current`) that the `localizedRoute` pipe reads, so a switch dirties the
consuming views; the URL hot-swap runs off an RxJS subscription (`LocalizedLanguage.changes`); and the
`<html lang>` sync is an `effect`. The demo app (`apps/test-app`) runs zoneless.

> Your i18n library must also be zoneless-friendly for the translated **text** to refresh — e.g.
> ngx-translate's `TranslatePipe` calls `markForCheck()` on language change, which schedules CD under
> zoneless. The localized **URLs/links** are handled by this library and update regardless.

## Advanced / low-level exports

Most apps only need `createLocalizedRouting`, `LocalizedLanguage`,
`LocalizedRoutePipe`, and the `RouteSegmentDictionary` type. For bespoke wiring
the building blocks are also exported: `createLocalizedSegmentMatcher`,
`detectLanguageFromUrl`, `normalizeLanguage`, `buildLocalizedUrlTree`,
`I18N_TOKEN_DATA_KEY`, the dictionary helpers (`translateSegment`,
`getAcceptedSpellings`, `isRouteSegmentToken`, `listRouteSegmentTokens`),
`LocalizedUrlService`, the `LOCALIZED_ROUTING_CONFIG` / `LANGUAGE_ACTIVATOR`
tokens, and the `LocalizedRoutingConfig` / `LanguageActivator` types.

---

## Migrating from the port/adapter API

The previous `provideLocalizedRouting(adapterClass, config)` + `LanguageProvider`
port has been replaced by the `createLocalizedRouting` bundle.

| Old | New |
|---|---|
| `provideLocalizedRouting(AdapterClass, config)` | `routing.provide(() => (lang) => /* activate */)` |
| `@Injectable` class implementing `LanguageProvider` (3 members) | a one-line activator factory |
| `LOCALIZED_ROUTING_APP_CONFIG` object + `defaultLanguage` | `createLocalizedRouting({ supportedLanguages, dictionary })` |
| `createLocalizedSegmentMatcher(token, dict)` + `data: { i18nToken }` | `routing.route(token, route?)` |
| a hand-written language-state service | inject `LocalizedLanguage` (`current` / `supported` / `set` / `changes`) |
| `LANGUAGE_PROVIDER`, `LanguageProvider`, `provideLocalizedRouting` | **removed** |
