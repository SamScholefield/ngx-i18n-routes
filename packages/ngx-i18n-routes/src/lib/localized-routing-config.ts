/**
 * localized-routing-config.ts
 * ---------------------------------------------------------------------------
 * The resolved configuration the library runs on, plus its DI token.
 *
 * The library ships NO route dictionary, language list, or default language of
 * its own — those are application data. A consumer declares them once via
 * {@link createLocalizedRouting}, which resolves them (filling defaults) into a
 * {@link LocalizedRoutingConfig} and binds it to {@link LOCALIZED_ROUTING_CONFIG}.
 * Every DI-based piece of the library (the language store, pipe, URL service,
 * initializer) reads config through that token. The non-DI route matcher takes
 * the dictionary as an explicit argument instead (it is built at route-eval
 * time, outside any injection context).
 *
 * The generic `TLanguage` parameter lets a consumer keep a narrow language
 * union (for example `'en' | 'de'`) end to end.
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';

import { PersistenceConfig } from './language-persistence';

/**
 * Token → per-language spelling map.
 *
 * Each key is a canonical token (a stable internal name you already keep as a
 * route const); each value is its spelling per language.
 *
 * Keep one token per path level. If a level needs two words (for example
 * "user-settings"), give it its own single token whose spellings contain the
 * hyphenated word, or nest it as two levels — do not put a slash inside a
 * spelling, because each token represents exactly one consumed URL segment.
 *
 * @example
 * const dictionary = {
 *   users:  { en: 'users',  de: 'benutzer' },
 *   create: { en: 'create', de: 'erstellen' },
 * } satisfies RouteSegmentDictionary<'en' | 'de'>;
 */
export type RouteSegmentDictionary<TLanguage extends string = string> = Record<
  string,
  Record<TLanguage, string>
>;

/**
 * How the URL is re-spelled: on a language switch, and after a navigation that
 * lands on a URL written in another language (a deep link while a different
 * language is stored, Back/Forward, a navigation that uses canonical tokens).
 *
 * - `'replace'` (default): rewrite the address bar in place via
 *   `Location.replaceState` — cosmetic, fastest, no navigation. Guarantees that
 *   the address bar is in the active language. Guards, resolvers, and
 *   `ActivatedRoute` do NOT re-run, and `Router.url` / `routerLinkActive` keep
 *   the spelling of the last real navigation until the next one.
 * - `'navigate'`: every re-spelling is a router navigation (with `replaceUrl`),
 *   never a `replaceState`. Guarantees that `Router.url` equals the address bar
 *   once navigation settles, so `ActivatedRoute.url` / `routerLinkActive` stay
 *   consistent. Every re-spelling runs the guards and resolvers of the page's
 *   routes again (the URL segments they matched have changed, which Angular's
 *   default `runGuardsAndResolvers` counts as a change), and a navigation that
 *   lands on another language's spelling is followed by a second, replacing
 *   one. A switch made during a navigation is applied when that navigation
 *   settles. Components are kept unless your `RouteReuseStrategy` says
 *   otherwise.
 */
export type LanguageChangeStrategy = 'replace' | 'navigate';

/**
 * The resolved configuration bound to {@link LOCALIZED_ROUTING_CONFIG}.
 *
 * Consumers don't build this by hand — {@link createLocalizedRouting} produces
 * it from the simpler setup object (filling `defaultLanguage`, `persistence`
 * and `syncDocumentLang` defaults) and returns it as `routing.config`. Its
 * type is public because that value is: pass it to `detectLanguageFromUrl`,
 * for example.
 */
export interface LocalizedRoutingConfig<TLanguage extends string = string> {
  /** Every language the application can render routes in. */
  readonly supportedLanguages: readonly TLanguage[];

  /** The language used when no other source names one. */
  readonly defaultLanguage: TLanguage;

  /** The single source of truth for how each route segment is spelled. */
  readonly dictionary: RouteSegmentDictionary<TLanguage>;

  /**
   * Where the visitor's choice is remembered. Defaults to `localStorage`,
   * `{ key: 'ngx-i18n-routes:lang' }`.
   */
  readonly persistence?: PersistenceConfig;

  /**
   * Whether the browser's preferred languages decide the starting language
   * when neither a stored choice nor the entry URL names one. Defaults to
   * `true`.
   */
  readonly browserLanguageFallback?: boolean;
  /** Whether the library keeps `<html lang>` in sync with the active language. Defaults to `true`. */
  readonly syncDocumentLang?: boolean;

  /** How a language switch is applied to the URL. Defaults to `'replace'`. */
  readonly languageChangeStrategy?: LanguageChangeStrategy;
}

/**
 * DI token for the resolved {@link LocalizedRoutingConfig}.
 * `createLocalizedRouting(...).provide(...)` binds the consumer's config to it.
 *
 * @example
 * private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
 */
export const LOCALIZED_ROUTING_CONFIG = new InjectionToken<LocalizedRoutingConfig>(
  'LOCALIZED_ROUTING_CONFIG',
);
