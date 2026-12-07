/**
 * index.ts
 * ---------------------------------------------------------------------------
 * Public surface of ngx-i18n-routes. The whole setup is one factory call:
 *
 *   import { createLocalizedRouting } from 'ngx-i18n-routes';
 *
 *   export const routing = createLocalizedRouting({
 *     supportedLanguages: ['en', 'de'],
 *     dictionary: { users: { en: 'users', de: 'benutzer' }, ... },
 *   });
 *
 *   // routes:        routing.route('users', { loadChildren: ... })
 *   // app.config.ts: routing.provide(() => { const t = inject(TranslateService);
 *   //                                        return (l) => t.use(l); })
 *   // components:    routing.injectLanguage()  →  current() · supported · set()
 *   //                routing.injectLinks()     →  commands() · currentUrlIn()
 *   //                routing.injectRouteState() →  activeTokens() · isActive()
 *   // templates:     ['users', 'detail', id] | localizedRoute
 *
 * The package is fully i18n-library-agnostic and ships NO adapter: the consumer
 * supplies a one-line `LanguageActivator` factory bridging their i18n library.
 * The library owns the active-language value; it never owns the i18n setup.
 *
 * Every name exported here is a semver commitment, so each one is listed
 * explicitly: nothing becomes public by being added to a file. The surface is
 * guarded by the API report (`api-report/ngx-i18n-routes.api.md`, checked by
 * the `api-report` target); a change here must come with a change there.
 * ---------------------------------------------------------------------------
 */

// Setup: the bundle everything else comes from.
export { createLocalizedRouting } from './lib/create-localized-routing';
export type { LocalizedRouting, LocalizedRoutingSetup } from './lib/create-localized-routing';
export type {
  LanguageChangeStrategy,
  LocalizedRoutingConfig,
  RouteSegmentDictionary,
} from './lib/localized-routing-config';
export type { LanguageActivator } from './lib/language-activator';

// The active language.
export { LocalizedLanguage } from './lib/localized-language';

// Links: in templates and in code.
export { LocalizedRoutePipe } from './lib/localized-route.pipe';
export { routeParam } from './lib/localized-links';
export type { LocalizedLinkPart, LocalizedLinks, RouteParam } from './lib/localized-links';

// The active route, and telling assistive tech when it changes.
export type { LocalizedRouteState } from './lib/localized-route-state';
export { provideLocalizedRouteAnnouncer } from './lib/localized-route-announcer';
export type {
  LocalizedRouteAnnouncement,
  LocalizedRouteAnnouncerOptions,
} from './lib/localized-route-announcer';

// Where the language comes from at startup, and where the choice is kept.
export { detectLanguageFromUrl } from './lib/language-detection';
export { cookiePersistence } from './lib/language-persistence';
export type {
  CookiePersistenceOptions,
  LanguagePersistence,
  PersistenceConfig,
} from './lib/language-persistence';
