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
 *   // components:    inject(LocalizedLanguage)  →  current() · supported · set()
 *
 * The package is fully i18n-library-agnostic and ships NO adapter: the consumer
 * supplies a one-line `LanguageActivator` factory bridging their i18n library.
 * The library owns the active-language value; it never owns the i18n setup.
 * ---------------------------------------------------------------------------
 */

// Primary API
export * from './lib/create-localized-routing';
export * from './lib/localized-language';
export * from './lib/language-activator';
export { cookiePersistence } from './lib/language-persistence';
export type {
  CookiePersistenceOptions,
  LanguagePersistence,
  PersistenceConfig,
} from './lib/language-persistence';
export * from './lib/localized-routing-config';
export * from './lib/localized-route.pipe';
export { provideLocalizedRouteAnnouncer } from './lib/localized-route-announcer';
export type {
  LocalizedRouteAnnouncement,
  LocalizedRouteAnnouncerOptions,
} from './lib/localized-route-announcer';
export type { LocalizedRouteState } from './lib/localized-route-state';
export { routeParam } from './lib/localized-links';
export type { LocalizedLinkPart, LocalizedLinks, RouteParam } from './lib/localized-links';

// Advanced / low-level building blocks (most consumers never touch these)
export * from './lib/route-segment-dictionary';
export * from './lib/localized-route-matcher';
export * from './lib/localized-url-builder';
export * from './lib/language-detection';
export * from './lib/localized-url.service';
