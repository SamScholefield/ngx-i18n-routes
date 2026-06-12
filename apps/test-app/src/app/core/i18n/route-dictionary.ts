/**
 * route-dictionary.ts
 * ---------------------------------------------------------------------------
 * The application's localized-routing data: which languages exist, which is
 * the default, and how every route segment is spelled per language.
 *
 * This is CONSUMER data — the ngx-i18n-routes package ships none of it. It is
 * passed to `provideLocalizedRouting(adapter, LOCALIZED_ROUTING_APP_CONFIG)`
 * in `app.config.ts` and to the route matchers via {@link localizedMatcher}.
 * ---------------------------------------------------------------------------
 */

import { UrlMatcher } from '@angular/router';
import {
  createLocalizedSegmentMatcher,
  LocalizedRoutingConfig,
  RouteSegmentDictionary,
} from 'ngx-i18n-routes';

/**
 * Every language the application can render routes in.
 *
 * Add a language by (1) extending this union and (2) adding the matching
 * spelling to every entry in {@link ROUTE_SEGMENT_DICTIONARY}. TypeScript will
 * flag any entry you forget, via the `satisfies` check on the dictionary.
 */
export type SupportedLanguage = 'en' | 'de';

/**
 * The list form of {@link SupportedLanguage}, used wherever the languages are
 * iterated at runtime (the language switcher, registration with ngx-translate).
 */
export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = ['en', 'de'] as const;

/** The language used when none can be detected from the entry URL. */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

/**
 * The master dictionary. Each key is a canonical token (a stable internal name
 * kept as a route const in `app.paths.ts`); each value is its spelling per
 * language.
 *
 * `as const satisfies ...` does two jobs at once:
 *   - `satisfies` enforces that every token has a spelling for every language.
 *   - `as const` keeps the literal types so {@link RouteSegmentToken} is the
 *     exact union of keys ("users" | "create" | ...) instead of plain `string`.
 */
export const ROUTE_SEGMENT_DICTIONARY = {
  // Top-level
  login: { en: 'login', de: 'anmelden' },

  // Feature roots
  users: { en: 'users', de: 'benutzer' },
  admin: { en: 'admin', de: 'verwaltung' },
  settings: { en: 'settings', de: 'einstellungen' },
  messages: { en: 'messages', de: 'nachrichten' },

  // Sections
  list: { en: 'list', de: 'alle' },
  create: { en: 'create', de: 'erstellen' },
  edit: { en: 'edit', de: 'bearbeiten' },
} as const satisfies RouteSegmentDictionary<SupportedLanguage>;

/**
 * The union of every canonical token, derived from the dictionary keys.
 */
export type RouteSegmentToken = keyof typeof ROUTE_SEGMENT_DICTIONARY;

/**
 * The app's localized-routing configuration, handed to
 * `provideLocalizedRouting` in `app.config.ts`.
 */
export const LOCALIZED_ROUTING_APP_CONFIG: LocalizedRoutingConfig<SupportedLanguage> = {
  supportedLanguages: SUPPORTED_LANGUAGES,
  defaultLanguage: DEFAULT_LANGUAGE,
  dictionary: ROUTE_SEGMENT_DICTIONARY,
};

/**
 * App-local matcher factory pre-bound to {@link ROUTE_SEGMENT_DICTIONARY}, so
 * route files don't repeat the dictionary argument. Typed to the app's token
 * union, so a typo'd token is a compile error.
 *
 * @param token - The canonical token for one translatable route level.
 * @returns A `UrlMatcher` for the `matcher` field of a `Route`.
 */
export function localizedMatcher(token: RouteSegmentToken): UrlMatcher {
  return createLocalizedSegmentMatcher(token, ROUTE_SEGMENT_DICTIONARY);
}
