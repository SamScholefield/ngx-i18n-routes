# ngx-i18n-routes — localized routing for Angular (any runtime i18n library)

Real-time, in-place translation of URL path segments when the language changes —
no page reload, no navigation, history-safe. `/users/create` and
`/benutzer/erstellen` resolve to the same route, and the address bar hot-swaps to
the active language on the fly.

The package is **fully i18n-library-agnostic**: it ships no adapter and depends on
no i18n library. All routing logic talks to a small `LanguageProvider` port; you
write a one-file adapter (~25 lines) in your app that binds the port to your
library (ngx-translate, Transloco, or your own). Your app likewise owns the route
dictionary, supported languages, and default language, and passes them in as a
`LocalizedRoutingConfig`.

This package is hand-rolled on purpose: the library that used to own this space,
`@gilsdav/ngx-translate-router`, is deprecated and unmaintained, and Angular's
built-in `$localize` route localization is build-time (one bundle per locale), so
it cannot hot-swap at runtime — and is the one model this approach does **not**
fit (see "Which i18n libraries fit").

## Public surface

| Export | Responsibility |
| --- | --- |
| `LocalizedRoutingConfig`, `RouteSegmentDictionary`, `LOCALIZED_ROUTING_CONFIG` | The consumer-provided config contract (dictionary + languages) and its DI token. |
| `LanguageProvider`, `LANGUAGE_PROVIDER` | The port interface your i18n adapter implements + its DI token. |
| `provideLocalizedRouting(adapter, config)` | One-call wiring: binds both tokens, detects the entry language, starts URL sync. |
| `createLocalizedSegmentMatcher(token, dictionary)` | `UrlMatcher` factory so any language's spelling resolves to one route. |
| `LocalizedRoutePipe` | `routerLink` pipe emitting language-correct command arrays. |
| `buildLocalizedUrlTree(router, language, dictionary)` | Rebuilds the active URL in a chosen language. |
| `detectLanguageFromUrl(urlPath, config)` | Detects the language of the entry URL at startup. |
| `LocalizedUrlService` | Hot-swaps the address bar on language change and after navigation. |
| `translateSegment`, `getAcceptedSpellings`, `isRouteSegmentToken`, `listRouteSegmentTokens`, `normalizeLanguage` | Pure dictionary lookup helpers (all take the dictionary/config explicitly). |

## Requirements

- Angular 21, standalone bootstrap (`provideRouter`).
- A runtime i18n library (ngx-translate, Transloco, or your own) already configured.
- **`withComponentInputBinding()` enabled** — required for route params to reach
  component inputs (see "Component input binding").

## Setup

### 1. Declare your dictionary, languages, and config

Your app owns this data (the package ships none):

```ts
// core/i18n/route-dictionary.ts
import { LocalizedRoutingConfig, RouteSegmentDictionary } from 'ngx-i18n-routes';

export type SupportedLanguage = 'en' | 'de';

export const ROUTE_SEGMENT_DICTIONARY = {
  users:  { en: 'users',  de: 'benutzer'  },
  create: { en: 'create', de: 'erstellen' },
} as const satisfies RouteSegmentDictionary<SupportedLanguage>;

export type RouteSegmentToken = keyof typeof ROUTE_SEGMENT_DICTIONARY;

export const LOCALIZED_ROUTING_APP_CONFIG: LocalizedRoutingConfig<SupportedLanguage> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: ROUTE_SEGMENT_DICTIONARY,
};
```

One token per path level. For a two-word level, give it one token whose spellings
contain the word (e.g. `user-settings`), or nest it — never put a slash inside a
spelling.

### 2. Write your adapter (see "Writing your own adapter") and add the providers

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideLocalizedRouting } from 'ngx-i18n-routes';

import { routes } from './app.routes';
import { MyLanguageProvider } from './core/i18n/my-language.provider';
import { LOCALIZED_ROUTING_APP_CONFIG } from './core/i18n/route-dictionary';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()), // <-- input binding ON
    provideHttpClient(),
    // ...your i18n library's providers...
    provideLocalizedRouting(MyLanguageProvider, LOCALIZED_ROUTING_APP_CONFIG),
  ],
};
```

### 3. Define your routes

Three level types:

- **Translatable level** → custom matcher **plus** `data: { i18nToken: '<token>' }`
  (the `i18nToken` must match the token passed to the matcher).
- **Parameter level** → standard `path: ':userId'`. Keep parameters on their own
  level, never inside a matcher.
- **Index level** → standard `path: ''`.

The matcher runs at module-evaluation time (no DI there), so it takes your
dictionary explicitly. A one-line wrapper in your app avoids repeating it:

```ts
// core/i18n/route-dictionary.ts (continued)
import { UrlMatcher } from '@angular/router';
import { createLocalizedSegmentMatcher } from 'ngx-i18n-routes';

export function localizedMatcher(token: RouteSegmentToken): UrlMatcher {
  return createLocalizedSegmentMatcher(token, ROUTE_SEGMENT_DICTIONARY);
}
```

```ts
// app.routes.ts
import { Routes } from '@angular/router';
import { localizedMatcher } from './core/i18n/route-dictionary';

export const routes: Routes = [
  {
    matcher: localizedMatcher('users'),
    data: { i18nToken: 'users' },
    children: [
      {
        matcher: localizedMatcher('create'),
        data: { i18nToken: 'create' },
        component: UserCreateComponent,
      },
      { path: ':userId', component: UserDetailComponent }, // param level
      { path: '', component: UserListComponent },          // index level
    ],
  },
];
```

### 4. Use the pipe for links

```html
<a [routerLink]="['users', 'create'] | localizedRoute">New user</a>
<!-- en: /users/create   de: /benutzer/erstellen -->

<a [routerLink]="['users', userId()] | localizedRoute">View</a>
<!-- en: /users/123      de: /benutzer/123  (id passes through) -->
```

Import `LocalizedRoutePipe` into the component that uses it (standalone).

### 5. Switch language anywhere

Use your i18n library's normal switch call — the address bar and all `routerLink`s
hot-swap automatically:

```ts
this.translateService.use('de');           // ngx-translate
this.translocoService.setActiveLang('de'); // Transloco
```

## Which i18n libraries fit

Any **runtime** library fits — it only needs to expose: the active language, a
"language changed" stream, and a way to register/activate languages. The port
maps 1:1 onto the common libraries:

| Port member | ngx-translate | Transloco |
| --- | --- | --- |
| `getCurrentLanguage()` | `currentLang` | `getActiveLang()` |
| `languageChanges` | `onLangChange` | `langChanges$` |
| `registerAndActivate()` | `addLangs` + `setFallbackLang` + `use` | `setAvailableLangs` + `setDefaultLang` + `setActiveLang` |

**Does not fit: Angular built-in `$localize`.** It is build-time (one bundle per
locale, switched by serving a different build), so there is no runtime language-change
event to drive the hot-swap. The dictionary/matcher/builder could still generate
localized links, but the real-time swap — the point of this package — does not apply.

## Writing your own adapter

Implement the three-member `LanguageProvider` port in your app and pass the class
to `provideLocalizedRouting(...)`. Return values already normalized to a supported
language via `normalizeLanguage(value, config)`.

```ts
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { LanguageProvider, normalizeLanguage } from 'ngx-i18n-routes';

import { LOCALIZED_ROUTING_APP_CONFIG, SupportedLanguage } from './route-dictionary';

@Injectable()
export class MyLanguageProvider implements LanguageProvider<SupportedLanguage> {
  private readonly myI18n = inject(MyI18nService);

  readonly languageChanges: Observable<SupportedLanguage> = this.myI18n.onChange$.pipe(
    map((lang) => normalizeLanguage(lang, LOCALIZED_ROUTING_APP_CONFIG)),
  );

  getCurrentLanguage(): SupportedLanguage {
    return normalizeLanguage(this.myI18n.active, LOCALIZED_ROUTING_APP_CONFIG);
  }

  registerAndActivate(supported: readonly SupportedLanguage[], initial: SupportedLanguage): void {
    this.myI18n.setSupported([...supported]);
    this.myI18n.activate(initial);
  }
}
```

## Component input binding

Route params still bind to component inputs, because parameters live on standard
`path: ':userId'` levels — the matchers only sit on the static word levels.

```ts
export class UserDetailComponent {
  readonly userId = input.required<number, string>({
    transform: (rawValue: string) => Number(rawValue),
  });
}
```

- The **field name** binds to the route param (`userId` ↔ `:userId`); use
  `{ alias: 'userId' }` to differ.
- Params are always **strings**; transform if you need a number.
- The first arg to `input(...)` is the default value, not an alias.

### The one way to break param binding

Custom matchers do **not** create params automatically. If you capture a param
inside a matcher, return it in `posParams` yourself or the input binds to nothing:

```ts
return { consumed: segments.slice(0, 2), posParams: { userId: segments[1] } };
```

Keeping params on their own standard level avoids this entirely.

## Behavior across the tricky cases

- **Language hot-swap:** `Location.replaceState`, so no navigation, no guard/resolver
  re-run, no component teardown. Inputs do not re-emit — correct, the id is unchanged.
- **History state:** `replaceState` is called with the existing `history.state`, so
  navigation id and scroll restoration survive; Back/Forward keep working.
- **Back/Forward into a stale-language URL:** it still resolves (matcher accepts any
  language), params bind during the real navigation, then `NavigationEnd` normalizes
  the bar.
- **Deep link / refresh:** the entry URL's language is detected and activated before
  first paint — no boot-in-default-then-flash.

## Gotchas

- **Guards/resolvers do not re-run on a language switch** — by design (no navigation).
- **Pipe is impure on purpose.** A pure pipe memoizes on input identity and would NOT
  recompute links when the language changes (the input array reference is unchanged),
  producing stale links. Impure keeps links correct; the per-call cost is a tiny map.
- **SSR:** `history`/`replaceState` are browser-only and guarded by `isPlatformBrowser`.
  For server-side detection, set the entry path from the request instead of
  `window.location`.
- **Missing translation:** degrades to the canonical token spelling, not a 404.
- **Named (non-primary) outlets:** the URL builder walks the primary outlet chain;
  multiple named outlets would need to also walk `children`.
- **Parameter value equal to a token spelling:** a record literally named `create`
  would be translated by the pipe; build such links manually.

## Adding a language

1. Extend your `SupportedLanguage` union (e.g. `'en' | 'de' | 'fr'`) and
   `supportedLanguages` in your config.
2. Add the new spelling to **every** entry in your dictionary (TypeScript enforces
   this via `satisfies RouteSegmentDictionary<SupportedLanguage>` — missing entries
   won't compile).
3. Provide the message file for the new language in your i18n library as usual.
