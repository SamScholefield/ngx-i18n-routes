# Localized routing for Angular 21 (ngx-translate / Transloco / any runtime i18n)

Real-time, in-place translation of URL path segments when the language changes —
no page reload, no navigation, history-safe. `/user/create` and
`/benutzer/erstellen` resolve to the same route, and the address bar hot-swaps to
the active language on the fly.

The module is **i18n-library-agnostic**. All routing logic talks to a small
`LanguageProvider` port; a one-file adapter binds it to your library. ngx-translate
and Transloco adapters are included; writing another is ~25 lines.

This module is hand-rolled on purpose: the library that used to own this space,
`@gilsdav/ngx-translate-router`, is deprecated and unmaintained, and Angular's
built-in `$localize` route localization is build-time (one bundle per locale), so
it cannot hot-swap at runtime — and is the one model this approach does **not**
fit (see "Which i18n libraries fit").

## Files

| File | Responsibility | Library-specific? |
| --- | --- | --- |
| `route-segment-dictionary.ts` | Token → per-language spelling map + lookups. **Edit to add routes/languages.** | No |
| `language-provider.ts` | The `LanguageProvider` port interface + `LANGUAGE_PROVIDER` token. | No |
| `localized-route-matcher.ts` | `UrlMatcher` factory so any language's spelling resolves to one route. | No |
| `localized-url-builder.ts` | Rebuilds the active URL in a chosen language. | No |
| `language-detection.ts` | Detects the language of the entry URL at startup. | No |
| `localized-url.service.ts` | Hot-swaps the address bar on language change and after navigation. | No (uses port) |
| `localized-route.pipe.ts` | `routerLink` pipe emitting language-correct command arrays. | No (uses port) |
| `localized-routing.providers.ts` | `provideLocalizedRouting(adapter)` — one-call wiring. | No (uses port) |
| `adapters/ngx-translate-language-provider.ts` | Adapter for `@ngx-translate/core`. | **ngx-translate** |
| `adapters/transloco-language-provider.ts` | Adapter for `@jsverse/transloco`. | **Transloco** |
| `example.routes.ts` | Worked example routes + components. | No |
| `index.ts` | Barrel (port + logic; adapters imported directly). | No |

## Requirements

- Angular 21, standalone bootstrap (`provideRouter`).
- A runtime i18n library (ngx-translate, Transloco, or your own) already configured.
- **`withComponentInputBinding()` enabled** — required for route params to reach
  component inputs (see "Component input binding").

## Setup

### 1. Enable input binding and add the providers — pass your adapter

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';
import { provideLocalizedRouting } from './localized-routing';

// Import ONLY the adapter for the library you use:
import { NgxTranslateLanguageProvider }
  from './localized-routing/adapters/ngx-translate-language-provider';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()), // <-- input binding ON
    provideHttpClient(),
    // ...your i18n library's providers...
    provideLocalizedRouting(NgxTranslateLanguageProvider),
  ],
};
```

Transloco is identical apart from the adapter:

```ts
import { TranslocoLanguageProvider }
  from './localized-routing/adapters/transloco-language-provider';
// ...
provideLocalizedRouting(TranslocoLanguageProvider),
```

### 2. Define your routes

Three level types:

- **Translatable level** → custom matcher **plus** `data: { i18nToken: '<token>' }`
  (the `i18nToken` must match the token passed to the matcher).
- **Parameter level** → standard `path: ':userId'`. Keep parameters on their own
  level, never inside a matcher.
- **Index level** → standard `path: ''`.

```ts
import { Routes } from '@angular/router';
import { createLocalizedSegmentMatcher } from './localized-routing';

export const routes: Routes = [
  {
    matcher: createLocalizedSegmentMatcher('user'),
    data: { i18nToken: 'user' },
    children: [
      {
        matcher: createLocalizedSegmentMatcher('create'),
        data: { i18nToken: 'create' },
        component: UserCreateComponent,
      },
      { path: ':userId', component: UserDetailComponent }, // param level
      { path: '', component: UserListComponent },          // index level
    ],
  },
];
```

### 3. Add route segments to the dictionary

Everything keys off `ROUTE_SEGMENT_DICTIONARY` in `route-segment-dictionary.ts`:

```ts
export const ROUTE_SEGMENT_DICTIONARY = {
  user:   { en: 'user',   de: 'benutzer'  },
  create: { en: 'create', de: 'erstellen' },
} as const satisfies Record<string, SegmentTranslations>;
```

One token per path level. For a two-word level, give it one token whose spellings
contain the word, or nest it.

### 4. Use the pipe for links

```html
<a [routerLink]="['user', 'create'] | localizedRoute">New user</a>
<!-- en: /user/create   de: /benutzer/erstellen -->

<a [routerLink]="['user', userId()] | localizedRoute">View</a>
<!-- en: /user/123      de: /benutzer/123  (id passes through) -->
```

Import `LocalizedRoutePipe` into the component that uses it (standalone).

### 5. Switch language anywhere

Use your i18n library's normal switch call — the address bar and all `routerLink`s
hot-swap automatically:

```ts
this.translateService.use('de');         // ngx-translate
this.translocoService.setActiveLang('de'); // Transloco
```

## Which i18n libraries fit

Any **runtime** library fits — it only needs to expose: the active language, a
"language changed" stream, and a way to register/activate languages. The included
adapters map these 1:1:

| Port member | ngx-translate | Transloco |
| --- | --- | --- |
| `getCurrentLanguage()` | `currentLang` | `getActiveLang()` |
| `languageChanges` | `onLangChange` | `langChanges$` |
| `registerAndActivate()` | `addLangs` + `setDefaultLang` + `use` | `setAvailableLangs` + `setDefaultLang` + `setActiveLang` |

**Does not fit: Angular built-in `$localize`.** It is build-time (one bundle per
locale, switched by serving a different build), so there is no runtime language-change
event to drive the hot-swap. The dictionary/matcher/builder could still generate
localized links, but the real-time swap — the point of this module — does not apply.

## Writing your own adapter

Implement the three-member `LanguageProvider` interface and pass the class to
`provideLocalizedRouting(...)`. Return values already normalized to a supported
language via `normalizeLanguage`.

```ts
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { LanguageProvider } from '../language-provider';
import { normalizeLanguage, SupportedLanguage } from '../route-segment-dictionary';

@Injectable()
export class MyLanguageProvider implements LanguageProvider {
  private readonly myI18n = inject(MyI18nService);

  readonly languageChanges: Observable<SupportedLanguage> =
    this.myI18n.onChange$.pipe(map((lang) => normalizeLanguage(lang)));

  getCurrentLanguage(): SupportedLanguage {
    return normalizeLanguage(this.myI18n.active);
  }

  registerAndActivate(supported: readonly SupportedLanguage[], initial: SupportedLanguage): void {
    this.myI18n.setSupported([...supported]);
    this.myI18n.activate(initial);
  }
}
```

Keep adapters in their own files and import them directly (never via the barrel),
so an app only pulls in the translation library it actually uses.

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
  For server-side detection, set the entry path from the request in
  `provideLocalizedRouting` instead of `window.location`.
- **Missing translation:** degrades to the canonical token spelling, not a 404.
- **Named (non-primary) outlets:** the URL builder walks the primary outlet chain;
  multiple named outlets would need to also walk `children`.
- **Parameter value equal to a token spelling:** a record literally named `create`
  would be translated by the pipe; build such links manually.

## Adding a language

1. Extend `SupportedLanguage` (e.g. `'en' | 'de' | 'fr'`) and `SUPPORTED_LANGUAGES`.
2. Add the new spelling to **every** entry in `ROUTE_SEGMENT_DICTIONARY`
   (TypeScript enforces this — missing entries won't compile).
3. Provide the message file for the new language in your i18n library as usual.
