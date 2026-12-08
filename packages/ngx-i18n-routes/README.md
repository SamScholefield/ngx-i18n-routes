# ngx-i18n-routes

**Localized routing for Angular — URLs spelled in the active language, with live, history-safe
switching.** `/users/detail/42` and `/benutzer/details/42` resolve to the same route and component;
flip the language and the address bar (and every link) re-spells in place, with no reload and no
navigation.

It is **i18n-library-agnostic**: it depends on no translation library. You give it a small config
object (your languages + a dictionary of per-language URL spellings) and a one-line *activator* that
hands the active language to whatever renders your text — ngx-translate, Transloco, or your own store.

---

## What it does

A consumer declares, per path level, how a route segment is spelled in each language (e.g. the token
`detail` → `detail` / `details`). From that, the package makes URLs first-class localized:

- **Localized URLs, one component.** Any language's spelling of a path resolves to the same route —
  `/users/detail/42`, `/benutzer/details/42`, even mixed spellings — so you keep a single route tree.
- **Live, in-place language switching.** Changing language rewrites the address bar and re-spells
  every `routerLink` on the fly via `Location.replaceState` — **no navigation**, no guard/resolver
  re-run, no component teardown, browser history preserved.
- **Deep-linking & auto-detection.** On first load the entry URL's language is detected and activated
  **before first paint** — open `/benutzer/alle` and it boots straight into German, no
  default-then-flash. When your activator returns the load of the texts, as the ngx-translate
  one-liner does, the first paint waits for them too. A URL that names no language (`/`) starts in the
  language the visitor's browser prefers. See
  [Which language the app starts in](#which-language-the-app-starts-in).
- **Dynamic params pass straight through.** Localized matchers sit only on word segments; ids and
  slugs on their own `:id` level are copied verbatim (`42` stays `42`) and still bind to component
  inputs.
- **Remembers the choice.** When the visitor switches language (a call to `set()`), the choice is
  stored, and a stored choice wins over the URL on the next visit. Just opening a link in some
  language stores nothing, so a first visit never pins the language. It is stored in `localStorage` by
  default, in a cookie the server can read if you prefer, or wherever you like; a storage that is
  blocked or full is tolerated. See [Remembering the choice](#remembering-the-choice).
- **Accessibility, handled.** `<html lang>` is kept in sync with the active language automatically
  (in the browser and in server-rendered HTML), so assistive tech pronounces translated content
  correctly — one of the most commonly missed i18n a11y details, done for you. An opt-in route
  announcer tells screen-reader users about page changes and language switches.
- **The parts a language switch would leave stale, covered.** Navigation highlighting that survives a
  switch (`isActive('users')`), a page title that is re-translated on a switch, and the announcer. See
  [Highlighting, title and announcements](#6-highlighting-title-and-announcements).
- **Zoneless or zone.js — same code.** The package never touches `NgZone`. The active language is an
  Angular **signal**, link re-spelling rides the template's normal reactivity, the URL updates run off
  RxJS, and `<html lang>` is written the moment the language is set. It is tested both ways: its own
  tests and the demo run without zone.js, and the consumer app of the compatibility check runs with
  and without it.
- **Small and cheap.** Matching a route is a `Set` lookup per segment. Nothing polls or watches: the
  URL is rebuilt only after a navigation and on a language switch. The whole package is **about 5 kB
  minified and gzipped**, and about 4 kB when you use only the setup and the link pipe: the route
  announcer and the cookie persistence are dropped by tree-shaking when you do not import them. See
  [Size](#size) for the figures and how they were measured.
- **Any location strategy.** The URL is read and written through Angular's `Location`, so hash
  routing (`withHashLocation()`) and an app served from a sub-path (`<base href="/app/">`) behave the
  same as an app at the root.
- **Server rendering in the right language.** On the server the language is taken from the URL of the
  request, so `/benutzer/alle` is rendered with German links, German text and `<html lang="de">`, and
  the browser hydrates it without a switch. Browser-only APIs (`localStorage`, `replaceState`) are
  never touched on the server. See [SSR](#server-side-rendering-ssr).
- **Owns the language *value*, never your i18n *setup*.** Loaders, fallback language, and translation
  files stay entirely yours; the package only owns "which language is active" and pushes it to your
  i18n library through your one-line activator.

---

## How it does it

- **A per-segment dictionary + a custom `UrlMatcher`.** Each translatable path level gets a matcher
  built from the dictionary that accepts *any* supported spelling (plus the canonical token), so the
  router resolves every language's URL to the same route. Spellings are pre-computed into a `Set` at
  route-definition time, so matching stays `O(1)`.
- **One library-owned source of truth.** A `LocalizedLanguage` service holds the active language in a
  synchronous **signal**. Everything reads from it: the link pipe, the link builder and the URL
  synchroniser. Because it's a signal set *synchronously*, links and the URL re-spell with zero lag —
  independent of when your translation files finish loading.
- **A push-only activator bridges to your i18n library.** When the language changes, the service
  updates its signal, persists it, then calls *your* activator (`lang => translate.use(lang)`) to make
  the text follow. Your i18n library never drives the language — it follows. At startup the activator
  is called from an app initializer, and a promise or observable it returns is handed to Angular, which
  holds the first component back until the texts are there.
- **In-place URL rewriting.** A navigation listener and a language-change subscription rebuild the
  current URL in the target language and apply it with `Location.replaceState` (preserving
  `history.state`), so switching is cosmetic — no router navigation occurs.
- **A small impure pipe for links.** `localizedRoute` translates the canonical tokens in a
  `routerLink` array and passes parameter values through. It's deliberately impure so links re-spell
  on a language change; the work per call is a tiny array map, and it re-reads the language signal so
  it stays correct under zoneless.

---

## Get started

### Install

```bash
npm install ngx-i18n-routes
```

**Peer dependencies** (already in any Angular app — nothing new is pulled in): `@angular/common`,
`@angular/core`, `@angular/router` (`>=21.1.0 <23.0.0`), and `rxjs` (`^7.8`). The one direct
dependency is `tslib`, which every Angular app has as well. **No i18n library is added** as a
dependency.

**Compatibility**

| ngx-i18n-routes | Angular      | Tested on every change         |
| --------------- | ------------ | ------------------------------ |
| 1.x             | 21.1 to 22.x | 21.1.0, 21.2 and the newest 22 |

TypeScript and Node are whatever your Angular version asks for; the package adds no requirement of
its own. Angular 23 is not in the range until it has been tested: npm will say so when you install.

**Requirements**

- Angular 21.1 or newer, with standalone bootstrap (`provideRouter`).
- Something that renders your *text* in the active language: ngx-translate, Transloco, or a store of
  your own. The package handles the *URLs*; your i18n library handles the words.

The package does not need `withComponentInputBinding()`. Enable it if your components take route
parameters as inputs, as the examples below do: a parameter on its own `:id` level reaches the input
in every language.

### 1. Declare your config

This is the entire setup surface — your languages and a dictionary of per-language URL spellings.

```ts
// core/i18n/localized-routing.ts
import { createLocalizedRouting, RouteSegmentDictionary } from 'ngx-i18n-routes';

export type SupportedLanguage = 'en' | 'de';

const dictionary = {
  users:  { en: 'users',  de: 'benutzer' },
  list:   { en: 'list',   de: 'alle' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<SupportedLanguage>;

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
});
```

> Pass the dictionary **inline** (or `satisfies`-typed, as above) — never annotate it
> `const dictionary: RouteSegmentDictionary = …`, which widens the keys to `string` and breaks
> `routing.route()`'s type-safe token names.

### 2. Provide it — the whole adapter is one line

```ts
// app.config.ts
import { ApplicationConfig, inject } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { routes } from './app.routes';
import { routing } from './core/i18n/localized-routing';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideTranslateService({ fallbackLang: 'en', loader: /* … */ }),
    routing.provide(() => {
      const translate = inject(TranslateService);
      return (language) => translate.use(language); // ← the entire adapter
    }),
  ],
};
```

### 3. Declare routes — name each token once

```ts
// app.routes.ts
import { Routes } from '@angular/router';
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

`routing.route(token, route?)` derives both the localized URL matcher *and* the internal token tag
from the single token, and preserves any `data` / `children` / `loadComponent` / `loadChildren` you
pass. Plain routes — the `''` redirect, the `:id` param level, the `**` fallback — stay ordinary route
objects; only translatable word levels are wrapped.

### 4. Read or switch the language anywhere

```ts
import { Component } from '@angular/core';
import { routing } from './core/i18n/localized-routing';

@Component({
  selector: 'app-language-switcher',
  template: `
    @for (lang of language.supported; track lang) {
      <button [class.active]="language.current() === lang" (click)="language.set(lang)">
        {{ lang.toUpperCase() }}
      </button>
    }
  `,
})
export class LanguageSwitcher {
  protected readonly language = routing.injectLanguage();
}
```

`routing.injectLanguage()` returns the language store typed with **your** languages: here
`language.current()` is `'en' | 'de'`, and `language.set('fr')` does not compile. Call it wherever
`inject()` is allowed. A plain `inject(LocalizedLanguage)` returns the same instance typed with
`string`, for code that does not know the app's languages (a shared component library, for example).

`language.current()` is a synchronous signal, so it reacts everywhere it's read. **Route every
language change through `language.set()`** — it's the single dial the URLs, links, `<html lang>`, and
your i18n library all follow.

### 5. Link to localized routes

In a template, pipe a `routerLink` array through `localizedRoute`. In code, use the link builder from
`routing.injectLinks()`:

```ts
import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LocalizedRoutePipe, routeParam } from 'ngx-i18n-routes';
import { routing } from './core/i18n/localized-routing';

@Component({
  selector: 'app-user-row',
  imports: [RouterLink, LocalizedRoutePipe],
  template: `
    <a [routerLink]="['users', 'detail', id()] | localizedRoute">Open</a>
    <!-- en: /users/detail/42   ·   de: /benutzer/details/42 -->
    <button (click)="open()">Open</button>
    <a [routerLink]="links.currentUrlIn('de')">Deutsch</a>
  `,
})
export class UserRow {
  readonly id = input.required<number>();
  readonly slug = input.required<string>();

  private readonly router = inject(Router);
  protected readonly links = routing.injectLinks();

  protected open(): void {
    this.router.navigate(this.links.commands('users', 'detail', this.id()));
  }

  protected openBySlug(): void {
    this.router.navigate(this.links.commands('users', 'detail', routeParam(this.slug())));
  }
}
```

- **`links.commands(...parts)`** returns router commands for an absolute link in the active language.
  A bare string must be a token of your dictionary, so a misspelled token is a compile error. A number
  is written as it is. Any other string goes through **`routeParam(value)`**, which marks it as a
  parameter value. Objects the router understands (matrix parameters such as `{ sort: 'name' }`) pass
  through.
- **`links.currentUrlIn(language)`** returns the page the router is on as a `UrlTree` spelled in
  another language, with its route parameters, matrix parameters, query string and fragment. Bind it
  to `routerLink` for a language-switcher link, or serialize it for `hreflang` alternates
  (`router.serializeUrl(links.currentUrlIn('de'))`).
- Both read signals, so a template binding or a `computed` that calls them follows a language switch
  and a navigation.
- **Links are always absolute.** A token names one level of your route tree, so a list of tokens
  describes a path from the root. Relative links (`'../detail'`) are not built by the library.
- **A leading slash is not needed, and is accepted.** `['/users', 'detail', id]`,
  `['/', 'users', 'detail', id]` and `['users', 'detail', id]` give the same link through the pipe. As
  in `routerLink`, only the first entry is read that way.

### 6. Highlighting, title and announcements

Under the default `'replace'` strategy a language switch rewrites the address bar **without
navigating**. That is what makes it instant, and it is also why three things need help: `Router.url`
keeps the old spelling, so `routerLinkActive` goes stale; nothing re-titles the page; and nothing tells
a screen-reader user that the page changed language. The library covers all three.

**Navigation highlighting.** Ask which localized route is active in *tokens*, which do not depend on
the spelling:

```ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';
import { routing } from './core/i18n/localized-routing';

@Component({
  selector: 'app-nav',
  imports: [RouterLink, LocalizedRoutePipe],
  template: `
    <a
      [routerLink]="['users'] | localizedRoute"
      [class.active]="routeState.isActive('users')"
      [attr.aria-current]="routeState.isActive('users') ? 'page' : null"
    >
      Users
    </a>
  `,
})
export class Nav {
  protected readonly routeState = routing.injectRouteState();
}
```

`routeState.activeTokens()` is a signal of the tokens on the matched route, outermost first:
`['users', 'detail']` on `/users/detail/42` and on `/benutzer/details/42` alike.
`routeState.isActive(...tokens)` is true when the matched route starts with those tokens. Both change
on navigation and stay the same across a language switch. The token names are checked against your
dictionary.

**Page title.** On every language switch the library asks your application's `TitleStrategy` to title
the current page again (`updateTitle()` with the router's current snapshot). Put a translation *key* in
the route `title` and translate it in the strategy:

```ts
// routes
routing.route('list', { title: 'users.list.title', loadComponent: … })

// translated-title.strategy.ts
@Injectable()
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly translate = inject(TranslateService);
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const key = this.buildTitle(snapshot);
    if (key !== undefined) {
      // get() waits for the translation file, which may still be loading after a switch.
      this.translate.get(key).subscribe((text) => this.title.setTitle(text));
    }
  }
}

// app.config.ts
{ provide: TitleStrategy, useClass: TranslatedTitleStrategy }
```

- **Resolve the text asynchronously.** When the switch fires, your i18n library may still be loading
  the new language. Read the translation through an API that waits for it, as above, rather than
  synchronously.
- A title produced by a **resolver** (`title: myTitleResolver`) is not resolved again: the strategy is
  re-run with the snapshot the last navigation produced. Use a key and a strategy for titles that must
  follow the language.
- With Angular's default strategy the call simply sets the same title again.

**Announcements.** Opt in to a polite live region that announces the document title after each
navigation to another page and after each language switch:

```ts
// app.config.ts
import { provideLocalizedRouteAnnouncer } from 'ngx-i18n-routes';

providers: [
  routing.provide(…),
  provideLocalizedRouteAnnouncer(),
]
```

- It adds one visually hidden `aria-live="polite"` element to the end of `<body>`; you render nothing.
- The announcement waits until the application is stable, so a title translated after the translation
  file has loaded is announced in the new language.
- The page the visitor arrives on is not announced (the browser's page load is), nor is a re-spelling
  of the current page or a jump to an anchor on it.
- To word it yourself, pass `message`. It receives `{ title, language, reason }` (`reason` is
  `'navigation'` or `'language'`), runs in an injection context, and may return nothing to stay silent:

  ```ts
  provideLocalizedRouteAnnouncer({
    message: ({ title }) => inject(TranslateService).instant('a11y.nowOn', { title }),
  })
  ```
- It is a separate provider, so an app that does not use it does not ship it. Browser only: nothing is
  rendered on the server. It does not need the Angular CDK.

### Configuration reference

`createLocalizedRouting(setup)` accepts:

| field | required | default | meaning |
|---|---|---|---|
| `supportedLanguages` | ✅ | — | Every language the app can render routes in. Drives detection and the switcher. |
| `dictionary` | ✅ | — | Token → per-language spelling, one token per path level. Params are never listed (they pass through). |
| `defaultLanguage` | — | `supportedLanguages[0]` | The last resort: used when nothing is stored, the entry URL names no language and the browser prefers none of yours. |
| `browserLanguageFallback` | — | `true` | Start a visit to a URL that names no language in the language the browser prefers. `false` starts it in `defaultLanguage`. See [Which language the app starts in](#which-language-the-app-starts-in). |
| `persistence` | — | `{ key: 'ngx-i18n-routes:lang' }` | Where the visitor's choice is remembered: `{ key: '…' }` for `localStorage`, `cookiePersistence()` for a cookie, a factory for your own storage, or `false` for none. Only `set()` writes it; the language detected from the entry URL is never stored. A stored choice wins over the URL. See [Remembering the choice](#remembering-the-choice). |
| `syncDocumentLang` | — | `true` | Keep `<html lang>` in step with the active language. Set `false` to manage it yourself. |
| `languageChangeStrategy` | — | `'replace'` | How a switch is applied to the URL. `'replace'` rewrites the bar in place (cosmetic, fastest). `'navigate'` re-navigates so the router state stays consistent — see below. |

It returns a bundle: `routing.config` (the resolved config), `routing.route(token, route?)`,
`routing.provide(activatorFactory)`, and three typed accessors to call where `inject()` is allowed:
`routing.injectLanguage()` (the language store), `routing.injectLinks()` (the link builder) and
`routing.injectRouteState()` (the active route, in tokens).

The config is checked as soon as `createLocalizedRouting` runs, so a mistake is reported at the line
that made it:

- it **throws** when `supportedLanguages` is empty, or when `defaultLanguage` is not one of them;
- in development builds it **warns** in the console when a token has no spelling for a supported
  language, when a spelling is empty or contains `/`, `?`, `#` or `;` (a spelling is exactly one URL
  segment), and when the persistence key is empty. Each message names the token and the language.

#### `languageChangeStrategy`: `'replace'` vs `'navigate'`

The library re-spells the URL at two moments: when the language is switched, and after any navigation
that lands on a URL written in another language. The second happens with a deep link in one language
while another is stored, with Back or Forward into an older history entry, and with a programmatic
`router.navigate(['/users'])` that uses canonical tokens. The strategy decides how the re-spelling is
applied, and with it what the **router** sees:

- **`'replace'` (default).** The address bar is rewritten in place via `Location.replaceState` — no
  navigation, nothing re-runs, history preserved. It's the cheapest option.
  - **Guaranteed:** the address bar is always spelled in the active language.
  - **Not guaranteed:** that the router agrees with the bar. Because no navigation occurs,
    **`Router.url`, `ActivatedRoute` (`url`/`params`/`data`), `routerLinkActive`, guards and
    resolvers keep the state of the last real navigation** until the next one. Drive any
    language-reactive UI from `LocalizedLanguage` (its `current` signal / `changes`) rather than the
    route.
  - **Covered for you:** navigation highlighting (`routing.injectRouteState().isActive(…)` instead of
    `routerLinkActive`), the page title (your `TitleStrategy` is re-run on every switch) and an
    announcement for assistive tech (`provideLocalizedRouteAnnouncer()`). See
    [Highlighting, title and announcements](#6-highlighting-title-and-announcements).
- **`'navigate'`.** Every re-spelling is a router navigation with `replaceUrl: true`; the library never
  edits the address bar behind the router's back.
  - **Guaranteed:** once navigation settles, **`Router.url` equals the address bar**, and
    `ActivatedRoute.url` / `routerLinkActive` are consistent with it. No history entry is added.
  - **The cost:** every re-spelling runs the guards and resolvers of the page's routes again, and a
    navigation that lands on another language's spelling is followed by a second, replacing
    navigation. Build links with the `localizedRoute` pipe and they are already spelled right, so that
    second navigation never happens for them.
  - They run again because the URL segments a route matched have changed, in the route itself or in
    one of its parents, and Angular's default `runGuardsAndResolvers` counts that as a change. A route
    can opt out: with `runGuardsAndResolvers: 'pathParamsChange'` when its own path is a parameter
    (`:id`), or with the function form. Components are not rebuilt unless your `RouteReuseStrategy`
    says so; the default keeps them.
  - A switch made while another navigation is still under way does not interrupt it. The switch is
    applied where that navigation lands, or to the page the visitor stays on if a guard rejects it or
    it fails.
  - The re-spelling is attempted once per navigation. If a redirect of your own sends the re-spelled
    URL somewhere else, or a guard rejects it, the library leaves things there rather than try again.
  - If the re-spelling fails with an error (a guard or resolver throws), the error goes to your
    `ErrorHandler`, as it does for a failed `routerLink` navigation, and the router emits its usual
    `NavigationError`. The URL stays as it was.

### Which language the app starts in

The starting language comes from the first of these that names a supported language. The order is
fixed:

1. **The stored choice**, if the visitor switched language on an earlier visit.
2. **The entry URL**, when its spelling points to one language: `/benutzer/alle` is German.
3. **The browser's preferred languages**: `navigator.languages` in the browser, the `Accept-Language`
   header on the server. They are tried in the visitor's order; each is matched exactly first
   (`pt-BR`), then by base language (`de-AT` starts the app in `de`).
4. **`defaultLanguage`.**

Step 3 only matters for a URL that names no language: `/`, a URL made of parameters only, or one whose
segments are spelled the same in every language. A German browser opening `/` starts in German; the
same browser opening `/users/list` gets English, because the URL says so.

Notes:

- **The browser language is never stored.** Only an explicit switch is. A visitor who never switches
  is detected afresh on every visit.
- **Turn it off** with `browserLanguageFallback: false`; such a visit then starts in `defaultLanguage`.
- **Caching with server rendering.** The response to a URL that names no language now depends on the
  `Accept-Language` header. If a shared cache or CDN sits in front of your server, send
  `Vary: Accept-Language` for those URLs (or do not cache their HTML), or turn the fallback off.
  URLs that name a language do not depend on the header.
- `detectLanguageFromUrl(path, routing.config)` is exported for your own use and looks at the URL
  only: it returns the language the URL is written in, or `defaultLanguage` when the URL names none.

### Remembering the choice

The `persistence` option decides where a language switch is remembered.

| value | stored in | readable on the server |
|---|---|---|
| `{ key: 'my-key' }` (default key `'ngx-i18n-routes:lang'`) | `localStorage` | no |
| `cookiePersistence()` | a cookie | **yes** |
| `() => LanguagePersistence` | anywhere you like | up to you |
| `false` | nowhere | — |

Whatever the storage, the rules are the same: **only an explicit switch (`set()`) writes**, the stored
choice is **read once at startup and wins over the URL**, a stored value that is not a supported
language is ignored, and **a failing read or write never breaks startup or a switch**.

#### A cookie the server can read

```ts
import { cookiePersistence, createLocalizedRouting } from 'ngx-i18n-routes';

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
  persistence: cookiePersistence(),
});
```

A cookie is sent with the request, so with server-side rendering **a returning visitor gets their
language in the server-rendered HTML, and nothing switches after hydration**. In the browser the cookie
is read from and written to `document.cookie`; on the server it is read from the request's `Cookie`
header (Angular's `REQUEST` token, which `@angular/ssr` provides) and never written.

`cookiePersistence(options)` takes:

| option | default | |
|---|---|---|
| `name` | `'ngx-i18n-routes-lang'` | The cookie's name. |
| `path` | `'/'` | The whole site. |
| `maxAge` | one year (`31536000`) | Lifetime in seconds. |
| `sameSite` | `'Lax'` | `'Lax'`, `'Strict'` or `'None'`. |
| `secure` | on HTTPS | Set when the page is served over HTTPS, and always with `sameSite: 'None'`. |
| `domain` | not set | Set it to share the choice across subdomains. |

Things to know:

- **Stored language ≠ URL language.** When the cookie says German and the visitor opens an English
  link, the server renders German under the English URL, and the browser then re-spells the address
  bar into German, as it always does for a stored choice. The server does not redirect.
- **Caching.** The response to one URL now depends on a cookie. If a shared cache or CDN sits in front
  of your server, make the cookie part of the cache key (or send `Vary: Cookie`), or do not cache the
  HTML.
- **Consent.** A language preference is a functional cookie. Whether it needs consent where your
  visitors are is for your application to decide; the library only writes it when the visitor switches
  language.

#### Your own storage

Pass a factory that returns an object with `read()` and `write()`. It runs in an injection context, as
the activator does, so it can `inject()` what backs it:

```ts
import { inject } from '@angular/core';
import { createLocalizedRouting, LanguagePersistence } from 'ngx-i18n-routes';

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
  persistence: (): LanguagePersistence => {
    const profile = inject(UserProfile);
    return {
      read: () => profile.language(), // a language, or null when none is stored
      write: (language) => profile.saveLanguage(language),
    };
  },
});
```

`read()` is synchronous, because the starting language must be known before the first paint: read from
something already in memory (a profile loaded before bootstrap, a value from transfer state).

### Writing the activator for your i18n library

The activator is a **factory** returning a one-liner that takes the language. It runs in an injection
context, so it can `inject()` your service. It is **push-only** — the package owns the active language
and calls your activator to make the text follow — and the language is already normalized, so the
activator never needs the config.

```ts
// ngx-translate
routing.provide(() => {
  const translate = inject(TranslateService);
  return (language) => translate.use(language);
});

// Transloco
routing.provide(() => {
  const transloco = inject(TranslocoService);
  return (language) => transloco.setActiveLang(language);
});

// Custom / no i18n library (e.g. translations in your own signal store)
routing.provide(() => {
  const i18n = inject(MyTranslationStore);
  return (language) => i18n.activate(language);
});
```

If your i18n library needs one-time setup (registering languages, a fallback), do it in the factory
body before returning the activator:

```ts
routing.provide(() => {
  const translate = inject(TranslateService);
  translate.addLangs(['en', 'de']);
  return (language) => translate.use(language);
});
```

#### Holding the first paint until the texts are here

The package has the language itself in place before the first paint: the address, the links and
`<html lang>` are right from the start. The texts are your i18n library's, and a page drawn before
they arrive is empty, or in your fallback language when that file is the faster one.

**Return the load from the activator and the first paint waits for it.** The activator may return a
promise or an observable that stands for "the texts of this language are being loaded":

```ts
// ngx-translate: use() returns an observable of the texts, so the one-liner already does it.
return (language) => translate.use(language);

// Transloco: setActiveLang() returns the service, so return the load yourself.
return (language) => {
  transloco.setActiveLang(language);
  return transloco.load(language);
};
```

- **For the starting language** the application does not start until the promise resolves, or the
  observable emits its first value or completes. This is the same in the browser and on the server, so
  server-rendered HTML has its texts as well.
- **On a switch nothing waits.** The address, the links and `<html lang>` change at once, and the
  texts follow when they arrive. An observable is subscribed to on a switch as well, so one that does
  its work on subscription runs every time.
- **A failed load does not keep the application from starting.** A rejected promise or an observable
  that errors goes to your `ErrorHandler`, at startup and on a switch, and the page is drawn with what
  your i18n library has.
- **There is no time limit.** A load that never settles keeps the application from starting, as any
  app initializer would. If your texts may never arrive, put a limit on the load in the activator.
- **To start without waiting,** return nothing: `(language) => { translate.use(language); }`. Any
  value that is not a promise or an observable is ignored.

The ngx-translate line is what the demo application runs, and the browser tests check its first paint
with the translation file slowed down. The Transloco and custom examples in this section are sketches
against those libraries' documented APIs.

### Server-side rendering (SSR)

No extra setup is needed: with Angular SSR in place, **the server renders the language of the URL it
was asked for.**

- **Detection.** The language is detected from the request URL, through the same code path as in the
  browser (Angular's `Location`, which on the server holds the URL of the request). A URL that names
  no language is rendered in the language of the request's `Accept-Language` header; see
  [Which language the app starts in](#which-language-the-app-starts-in).
- **Text.** Your activator is called on the server with that language, once per request, so your i18n
  library renders the text in it. When it returns the load of the texts, the server waits for it before
  it renders; see
  [Holding the first paint until the texts are here](#holding-the-first-paint-until-the-texts-are-here).
  Make sure the library can load its translations on the server: an HTTP loader needs an absolute URL
  there, or use a loader that reads the files directly.
- **Links and `<html lang>`.** Every `localizedRoute` link in the HTML is spelled in that language, and
  `<html lang>` is set in the HTML that is sent.
- **Hydration.** The browser starts from the same URL and resolves the same language, so the server
  markup is reused and nothing switches after hydration.

```text
GET /benutzer/alle
→ <html lang="de"> … <a href="/benutzer/alle"> … <a href="/benutzer/details/42">
```

**Known gap: a choice stored in `localStorage`.** The server cannot see the browser's `localStorage`.
When a visitor's stored choice differs from the language of the URL they open, the server renders the
URL's language, and the browser applies the stored one right after hydration: links, address bar,
`<html lang>` and text switch once. Nothing breaks and no hydration error is raised, but the first
paint is in the other language. Visitors without a stored choice, and visitors whose stored choice
matches the URL, are not affected.

**To close the gap, store the choice in a cookie:** `persistence: cookiePersistence()`. The server
reads it from the request and renders the stored language itself. See
[A cookie the server can read](#a-cookie-the-server-can-read).

`localStorage`, `replaceState` and the address-bar synchronisation are browser-only and are skipped on
the server.

### Zoneless apps, and apps with zone.js

No extra configuration is needed either way. The package never touches `NgZone` — language is a
signal, link re-spelling rides normal template reactivity, URL updates run off RxJS, and `<html lang>`
is written directly when the language is set. Deep links, a language switch and localized links are
tested in an app without zone.js and in the same app with `provideZoneChangeDetection()`.

> One caveat is on *your* side: for the translated **text** to refresh under zoneless, your i18n
> library must schedule change detection on a language change (ngx-translate's `TranslatePipe`, for
> example, calls `markForCheck()`). The localized **URLs and links** are handled by this package and
> update regardless.

---

## Limitations and edge cases

Each of these is pinned by a test, so none of them changes by accident.

- **One page has several URLs.** Every language's spelling of a path resolves to the page, and so do
  the token names themselves and any mix of them: `/users/list`, `/benutzer/alle` and `/users/alle`
  are one page. That is what makes shared links work in any language, and it also means a search
  engine can find the same page under more than one address. Say which one you mean: a
  `rel="canonical"` link per page, and `hreflang` alternates built with
  `router.serializeUrl(links.currentUrlIn(language))`.
- **The language is not a prefix of the URL.** There is no `/de/…`. The language of a URL is read from
  its spellings, so a URL whose segments are spelled the same in every language, or that consists of
  parameters only, names no language. See
  [Which language the app starts in](#which-language-the-app-starts-in) for what decides then.
- **Matching is case-sensitive**, as it is for a plain `path` route. `/Users/list` does not match the
  token `users` and goes to your wildcard route.
- **A token is exactly one URL segment.** A spelling cannot contain a slash; the config check warns
  about one that does. For two words, use a hyphen in the spelling or nest two levels.
- **Named outlets are not re-spelled.** A route in a named outlet matches every spelling of its
  token, like any other, and it stays open across a language switch. Only the primary outlet's part of
  the address is re-spelled: `/users/list(side:help)` becomes `/benutzer/alle(side:help)`.
- **The link pipe translates every string that is a token name.** In
  `['users', 'detail', name] | localizedRoute` a `name` that happens to be `'list'` is translated. Wrap
  values that come from data in `routeParam()`; `links.commands()` requires it, so there the compiler
  catches it. A parameter value that is already in the URL is never touched, whatever it equals.
- **Links are absolute.** Relative links (`'../detail'`) are not built by the library.
- **A URL that only your wildcard route matches is left as written,** on arrival and on a language
  switch, also where one of its segments happens to be a known spelling.
- **What a language switch does to the router depends on the strategy.** Under the default
  `'replace'` the address bar changes and the router's own state (`Router.url`, `ActivatedRoute`,
  `routerLinkActive`) keeps the old spelling until the next navigation. Under `'navigate'` they agree,
  and the guards and resolvers of the page run again. See
  [`languageChangeStrategy`](#languagechangestrategy-replace-vs-navigate) for what each guarantees.
- **A title produced by a resolver is not resolved again on a switch.** Use a translation key and a
  `TitleStrategy`; see [Highlighting, title and announcements](#6-highlighting-title-and-announcements).
- **The server cannot see `localStorage`.** A choice stored there is applied after hydration. Cookie
  persistence closes the gap; see [SSR](#server-side-rendering-ssr).

## Size

Measured on 2026-12-07, on the build of this version:

| | minified | minified and gzipped |
|---|---|---|
| The whole package | 15.0 kB | **5.1 kB** |
| Setup and link pipe only (`createLocalizedRouting`, `LocalizedRoutePipe`) | 12.9 kB | 4.2 kB |
| … with the route announcer | 14.1 kB | 4.8 kB |
| … with cookie persistence | 13.6 kB | 4.5 kB |

How: the published ES module is bundled for an application that imports those names, tree-shaken and
minified with esbuild (the minifier Angular's application builder uses), then compressed with gzip.
Angular, RxJS and tslib are not counted, since your app has them already. The file as published is
larger, because it keeps its documentation comments for your editor: 78 kB, 22 kB gzipped.

The repository's `tools/bundle-size.mjs` prints these figures, and CI fails when the whole package
grows past 6 kB minified and gzipped.

---

## Reference

### `LocalizedLanguage`

The library-owned source of truth for the active language. Get it with `routing.injectLanguage()`
(typed with your languages, written `TLanguage` below) or `inject(LocalizedLanguage)` (the same
instance, with `TLanguage` = `string`).

| member | type | notes |
|---|---|---|
| `current` | `Signal<TLanguage>` | The active language. Synchronous — reads never lag. It is already the right language when the store is first read: the starting language is worked out when the store is created. |
| `supported` | `readonly TLanguage[]` | Your configured languages. |
| `set(language)` | `(language: TLanguage) => void` | Switch language: updates the signal synchronously (URLs/links re-spell immediately), stores the choice, activates your i18n library, then emits on `changes`. Unknown values normalize to the default. Calling it with the active language still stores the choice, without re-activating or emitting. |
| `changes` | `Observable<TLanguage>` | Emits on every `set()` that changes the language. The starting language is not a change and is never emitted. |

### `LanguageActivator`

`(language: TLanguage) => unknown`: what the factory you pass to `routing.provide()` returns. It is
called with the starting language when the app starts and with the new language on every switch. A
promise or an observable it returns stands for the texts being loaded: the start of the application
waits for it, a switch does not, and a failure goes to your `ErrorHandler`. Anything else it returns is
ignored. See
[Holding the first paint until the texts are here](#holding-the-first-paint-until-the-texts-are-here).

### `LocalizedRoutePipe` (`localizedRoute`)

Builds a localized, absolute `routerLink` array — translating canonical tokens, passing everything
else through:

```html
<a [routerLink]="['users', 'detail', userId()] | localizedRoute">Open</a>
<!-- en: /users/detail/42   ·   de: /benutzer/details/42   (42 passes through) -->
```

| input entry | what happens |
|---|---|
| a string that is a dictionary token | translated to the active language |
| any other string, or a number | passed through (a parameter value) |
| `routeParam(value)` | written as it is, even when the value equals a token name |
| an object | passed through to the router (matrix parameters, for example) |

The first entry may start with a slash, the way `routerLink` is usually written. It is then split at
its slashes and each piece is handled as above: `['/users/detail', id]` is `['users', 'detail', id]`.
A slash in a later entry is part of a value, which the router escapes.

`null` or `undefined` instead of an array gives `null`, which `routerLink` renders as no link.

A string parameter value that happens to equal a token name (a record literally named `list`, say)
would be translated. Wrap it: `['users', 'detail', routeParam(name)] | localizedRoute`, with
`protected readonly routeParam = routeParam;` on the component so the template can call it.

### `routing.injectRouteState()`

The active localized route, in canonical tokens. See
[Highlighting, title and announcements](#6-highlighting-title-and-announcements).

| member | type | notes |
|---|---|---|
| `activeTokens` | `Signal<readonly Token[]>` | The tokens of the matched route, outermost first. Levels without a token (parameters, plain paths) are not listed. Changes on navigation; keeps its value across a language switch. |
| `isActive(...tokens)` | `(...tokens: Token[]) => boolean` | Whether the matched route starts with these tokens. Reads `activeTokens`, so a template binding follows navigation. |

### `provideLocalizedRouteAnnouncer(options?)`

Opt-in provider for the route announcer.

| option | default | |
|---|---|---|
| `message` | the document title | `(announcement: { title, language, reason }) => string \| null \| undefined`. Runs in an injection context. Return nothing to stay silent. |

### `routing.injectLinks()`

The link builder for code. See [Link to localized routes](#5-link-to-localized-routes).

| member | type | notes |
|---|---|---|
| `commands(...parts)` | `(...parts: LocalizedLinkPart<Token>[]) => unknown[]` | Router commands for an absolute link in the active language. Bare strings must be dictionary tokens; numbers, `routeParam()` values and router objects are written as they are. |
| `currentUrlIn(language)` | `(language: TLanguage) => UrlTree` | The current page spelled in another language, keeping parameters, query string and fragment. |

### `detectLanguageFromUrl(path, config)`

Returns the language a URL path is written in, or `config.defaultLanguage` when the URL names none
(`/`, parameters only, or a tie). It looks at the URL only: no storage, no browser languages. Pass
`routing.config`. Useful outside Angular's injection context, in a server redirect or a test, for
example. An optional third argument is returned instead of `config.defaultLanguage` when the URL
names none.

```ts
detectLanguageFromUrl('/benutzer/details/42', routing.config); // 'de'
```

### Everything the package exports

The public API is deliberately small, and every name in it is a semver commitment.

| export | kind | |
|---|---|---|
| `createLocalizedRouting` | function | The setup call. Returns the bundle: `config`, `route()`, `provide()`, `injectLanguage()`, `injectLinks()`, `injectRouteState()`. |
| `LocalizedLanguage` | service | The active-language store: `current`, `supported`, `set()`, `changes`. |
| `LocalizedRoutePipe` | pipe | `localizedRoute`, for `routerLink`. |
| `routeParam` | function | Marks a link value as a parameter, never translated. |
| `provideLocalizedRouteAnnouncer` | function | Opt-in route announcer. |
| `cookiePersistence` | function | Cookie-backed persistence. |
| `detectLanguageFromUrl` | function | URL-only language detection. |

Types: `RouteSegmentDictionary`, `LocalizedRoutingSetup`, `LocalizedRouting`, `LocalizedRoutingConfig`,
`LanguageActivator`, `LanguageChangeStrategy`, `PersistenceConfig`, `LanguagePersistence`,
`CookiePersistenceOptions`, `LocalizedLinks`, `LocalizedLinkPart`, `RouteParam`, `LocalizedRouteState`,
`LocalizedRouteAnnouncement`, `LocalizedRouteAnnouncerOptions`.

Everything else is internal and can change in any release: the DI tokens, the route matcher, the URL
builder and synchroniser, and the dictionary helpers are not exported. The exported surface is recorded
in [`api-report/ngx-i18n-routes.api.md`](api-report/ngx-i18n-routes.api.md) and checked in CI, so it
cannot change by accident.

**Reserved route-data key: `i18nToken`.** `routing.route(token, route)` stores the token in the
route's `data` under `i18nToken` and reads it back to re-spell URLs and to report the active tokens.
You will see it in `ActivatedRoute.data`. Do not set that key yourself: a value passed to
`routing.route()` under it is overwritten, and a value on a plain route would be taken for a token.

---

## Project

- **Changes between versions:** [CHANGELOG.md](https://github.com/SamScholefield/ngx-i18n-routes/blob/main/CHANGELOG.md)
- **Bugs and ideas:** [issues](https://github.com/SamScholefield/ngx-i18n-routes/issues)
- **Contributing:** [CONTRIBUTING.md](https://github.com/SamScholefield/ngx-i18n-routes/blob/main/CONTRIBUTING.md)
- **Security reports:** [SECURITY.md](https://github.com/SamScholefield/ngx-i18n-routes/blob/main/SECURITY.md)
- **Licence:** MIT
