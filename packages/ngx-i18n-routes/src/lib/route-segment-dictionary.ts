/**
 * route-segment-dictionary.ts
 * ---------------------------------------------------------------------------
 * Pure lookup helpers over a consumer-provided {@link RouteSegmentDictionary}.
 *
 * The design splits a URL into independent *segments* (one path level each)
 * rather than translating whole paths. Segments compose naturally with nested
 * routes, and dynamic parameters (for example `:userId`) simply pass through
 * untouched because they are never listed in the dictionary.
 *
 * Worked example of the data model:
 *
 *   canonical token   English spelling   German spelling
 *   ----------------   ----------------   ---------------
 *   "user"             "user"             "benutzer"
 *   "create"           "create"           "erstellen"
 *
 *   English URL : /user/create
 *   German URL  : /benutzer/erstellen
 *   Both resolve to the same route because both spellings map to the same
 *   canonical tokens ("user" then "create").
 *
 * The dictionary itself is application data and lives in the CONSUMER's code —
 * every helper here takes it as an explicit parameter.
 * ---------------------------------------------------------------------------
 */

import { LocalizedRoutingConfig, RouteSegmentDictionary } from './localized-routing-config';

/**
 * Returns every canonical token declared in the dictionary.
 *
 * @param dictionary - The consumer's route segment dictionary.
 * @returns All tokens, in declaration order.
 *
 * @example
 * listRouteSegmentTokens(dictionary); // -> ['user', 'create']
 */
export function listRouteSegmentTokens(dictionary: RouteSegmentDictionary): string[] {
  return Object.keys(dictionary);
}

/**
 * Translates one canonical token into its spelling for the requested language.
 *
 * Unknown tokens and missing spellings degrade to the token itself instead of
 * throwing, so a typo'd or untranslated token still produces a routable URL
 * (spelled canonically) rather than crashing link generation.
 *
 * @param token - The canonical token, for example `"create"`.
 * @param language - The target language.
 * @param dictionary - The consumer's route segment dictionary.
 * @returns The localized spelling, for example `"erstellen"` for German.
 *
 * @example
 * translateSegment('user', 'de', dictionary); // -> 'benutzer'
 * translateSegment('user', 'en', dictionary); // -> 'user'
 */
export function translateSegment<TLanguage extends string>(
  token: string,
  language: TLanguage,
  dictionary: RouteSegmentDictionary<TLanguage>,
): string {
  return dictionary[token]?.[language] ?? token;
}

/**
 * Returns the set of spellings that should resolve to the given token: the
 * canonical token name itself plus its spelling in every language it has.
 *
 * Including the canonical token name means a missing or untranslated spelling
 * still routes correctly (it degrades to the canonical word instead of 404).
 *
 * @param token - The canonical token to expand.
 * @param dictionary - The consumer's route segment dictionary.
 * @returns A set of accepted spellings for matching incoming URLs.
 *
 * @example
 * getAcceptedSpellings('create', dictionary); // -> Set { 'create', 'erstellen' }
 * // (the canonical name and the English spelling collapse inside the Set)
 */
export function getAcceptedSpellings(
  token: string,
  dictionary: RouteSegmentDictionary,
): ReadonlySet<string> {
  const spellings = new Set<string>([token]);
  const translations = dictionary[token];
  if (translations !== undefined) {
    for (const spelling of Object.values(translations)) {
      spellings.add(spelling);
    }
  }
  return spellings;
}

/**
 * Is the given string a canonical token in the dictionary?
 *
 * Used by the routerLink pipe to decide whether an entry should be translated
 * (a token) or passed through verbatim (a dynamic parameter value).
 *
 * @param candidate - Any string.
 * @param dictionary - The consumer's route segment dictionary.
 * @returns True if `candidate` is a key of the dictionary.
 *
 * @example
 * isRouteSegmentToken('user', dictionary); // -> true
 * isRouteSegmentToken('123', dictionary);  // -> false  (a parameter value)
 */
export function isRouteSegmentToken(
  candidate: string,
  dictionary: RouteSegmentDictionary,
): boolean {
  return Object.prototype.hasOwnProperty.call(dictionary, candidate);
}

/**
 * Coerces an arbitrary language string (for example from `TranslateService`)
 * into one of the configured supported languages, falling back to the
 * configured default when the value is unknown or empty.
 *
 * @param candidate - A language code, possibly undefined or unsupported.
 * @param config - The supported languages and default to coerce against.
 * @returns A guaranteed-supported language.
 *
 * @example
 * normalizeLanguage('de', config);      // -> 'de'
 * normalizeLanguage('fr', config);      // -> 'en'  (unsupported -> default)
 * normalizeLanguage(undefined, config); // -> 'en'
 */
export function normalizeLanguage<TLanguage extends string>(
  candidate: string | undefined,
  config: Pick<LocalizedRoutingConfig<TLanguage>, 'supportedLanguages' | 'defaultLanguage'>,
): TLanguage {
  const matched = config.supportedLanguages.find((language) => language === candidate);
  return matched ?? config.defaultLanguage;
}
