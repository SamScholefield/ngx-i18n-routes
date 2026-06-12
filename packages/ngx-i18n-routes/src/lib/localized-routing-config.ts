/**
 * localized-routing-config.ts
 * ---------------------------------------------------------------------------
 * The consumer-provided configuration contract.
 *
 * The library ships NO route dictionary, language list, or default language of
 * its own — all three are application data. The consumer declares them once,
 * passes them to `provideLocalizedRouting(adapter, config)`, and every DI-based
 * piece of the library (pipe, URL service, initializer) reads them through the
 * {@link LOCALIZED_ROUTING_CONFIG} token. Non-DI helpers (the route matcher)
 * take the dictionary as an explicit argument instead.
 *
 * The generic `TLanguage` parameter lets a consumer keep a narrow language
 * union (for example `'en' | 'de'`) end to end: TypeScript then enforces that
 * the dictionary has a spelling for every language and that the default
 * language is one of the supported ones.
 * ---------------------------------------------------------------------------
 */

import { InjectionToken } from '@angular/core';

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
 * export const ROUTE_SEGMENT_DICTIONARY = {
 *   users:  { en: 'users',  de: 'benutzer' },
 *   create: { en: 'create', de: 'erstellen' },
 * } as const satisfies RouteSegmentDictionary<'en' | 'de'>;
 */
export type RouteSegmentDictionary<TLanguage extends string = string> = Record<
  string,
  Record<TLanguage, string>
>;

/**
 * Everything the library needs to know about the consuming application's
 * languages and route spellings.
 */
export interface LocalizedRoutingConfig<TLanguage extends string = string> {
  /** Every language the application can render routes in. */
  readonly supportedLanguages: readonly TLanguage[];

  /** The language used when none can be detected from the entry URL. */
  readonly defaultLanguage: TLanguage;

  /** The single source of truth for how each route segment is spelled. */
  readonly dictionary: RouteSegmentDictionary<TLanguage>;
}

/**
 * DI token for the active {@link LocalizedRoutingConfig}.
 * `provideLocalizedRouting(adapter, config)` binds the consumer's config to it.
 *
 * @example
 * private readonly config = inject(LOCALIZED_ROUTING_CONFIG);
 */
export const LOCALIZED_ROUTING_CONFIG = new InjectionToken<LocalizedRoutingConfig>(
  'LOCALIZED_ROUTING_CONFIG',
);
