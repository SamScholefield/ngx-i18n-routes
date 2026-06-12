/**
 * route-segment-dictionary.ts
 * ---------------------------------------------------------------------------
 * The single source of truth for how each route segment is spelled in every
 * supported language.
 *
 * The design splits a URL into independent *segments* (one path level each)
 * rather than translating whole paths. Segments compose naturally with nested
 * routes, and dynamic parameters (for example `:userId`) simply pass through
 * untouched because they are never listed here.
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
 * ---------------------------------------------------------------------------
 */

/**
 * Every language the application can render routes in.
 *
 * Add a language by (1) extending this union and (2) adding the matching
 * spelling to every entry in {@link ROUTE_SEGMENT_DICTIONARY}. TypeScript will
 * flag any entry you forget, because the dictionary is checked against
 * `Record<RouteSegmentToken, SegmentTranslations>`.
 */
export type SupportedLanguage = 'en' | 'de';

/**
 * The list form of {@link SupportedLanguage}, used wherever we need to iterate
 * the languages at runtime (detection, scoring, registration with ngx-translate).
 */
export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = ['en', 'de'] as const;

/**
 * The language used when none can be detected from the entry URL.
 */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

/**
 * The per-language spellings of one route segment.
 *
 * Example: `{ en: 'create', de: 'erstellen' }`.
 */
export type SegmentTranslations = Record<SupportedLanguage, string>;

/**
 * The master dictionary. Each key is a canonical token (a stable internal name
 * you already keep as a route const); each value is its spelling per language.
 *
 * Keep one token per path level. If a level needs two words (for example
 * "user-settings"), give it its own single token whose spellings contain the
 * hyphenated word, or nest it as two levels — do not put a slash inside a
 * spelling, because each token represents exactly one consumed URL segment.
 *
 * `as const satisfies ...` does two jobs at once:
 *   - `satisfies` enforces that every token has a spelling for every language.
 *   - `as const` keeps the literal types so {@link RouteSegmentToken} is the
 *     exact union of keys ("user" | "create" | ...) instead of plain `string`.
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
} as const satisfies Record<string, SegmentTranslations>;

/**
 * The union of every canonical token, derived from the dictionary keys.
 * Example resolved type: `"user" | "create"`.
 */
export type RouteSegmentToken = keyof typeof ROUTE_SEGMENT_DICTIONARY;

/**
 * Returns every canonical token as a strongly typed array.
 *
 * `Object.keys` widens to `string[]`, so we cast back to the known key union.
 * The cast is safe because the array literally contains those keys.
 *
 * @returns All tokens declared in {@link ROUTE_SEGMENT_DICTIONARY}.
 *
 * @example
 * listRouteSegmentTokens(); // -> ['user', 'create']
 */
export function listRouteSegmentTokens(): RouteSegmentToken[] {
  return Object.keys(ROUTE_SEGMENT_DICTIONARY) as RouteSegmentToken[];
}

/**
 * Translates one canonical token into its spelling for the requested language.
 *
 * @param token - The canonical token, for example `"create"`.
 * @param language - The target language.
 * @returns The localized spelling, for example `"erstellen"` for German.
 *
 * @example
 * translateSegment('user', 'de'); // -> 'benutzer'
 * translateSegment('user', 'en'); // -> 'user'
 */
export function translateSegment(token: RouteSegmentToken, language: SupportedLanguage): string {
  return ROUTE_SEGMENT_DICTIONARY[token][language];
}

/**
 * Returns the set of spellings that should resolve to the given token: the
 * canonical token name itself plus its spelling in every language.
 *
 * Including the canonical token name means a missing or untranslated spelling
 * still routes correctly (it degrades to the canonical word instead of 404).
 *
 * @param token - The canonical token to expand.
 * @returns A set of accepted spellings for matching incoming URLs.
 *
 * @example
 * getAcceptedSpellings('create'); // -> Set { 'create', 'create', 'erstellen' }
 * // (duplicates collapse inside the Set)
 */
export function getAcceptedSpellings(token: RouteSegmentToken): ReadonlySet<string> {
  const spellings = new Set<string>();
  spellings.add(token);
  for (const language of SUPPORTED_LANGUAGES) {
    spellings.add(translateSegment(token, language));
  }
  return spellings;
}

/**
 * Type guard: is the given string a canonical token in the dictionary?
 *
 * Used by the routerLink pipe to decide whether an entry should be translated
 * (a token) or passed through verbatim (a dynamic parameter value).
 *
 * @param candidate - Any string.
 * @returns True if `candidate` is a key of {@link ROUTE_SEGMENT_DICTIONARY}.
 *
 * @example
 * isRouteSegmentToken('user'); // -> true
 * isRouteSegmentToken('123');  // -> false  (a parameter value, not a token)
 */
export function isRouteSegmentToken(candidate: string): candidate is RouteSegmentToken {
  return Object.prototype.hasOwnProperty.call(ROUTE_SEGMENT_DICTIONARY, candidate);
}

/**
 * Coerces an arbitrary language string (for example from `TranslateService`)
 * into a {@link SupportedLanguage}, falling back to {@link DEFAULT_LANGUAGE}
 * when the value is unknown or empty.
 *
 * @param candidate - A language code, possibly undefined or unsupported.
 * @returns A guaranteed-supported language.
 *
 * @example
 * normalizeLanguage('de');      // -> 'de'
 * normalizeLanguage('fr');      // -> 'en'  (unsupported -> default)
 * normalizeLanguage(undefined); // -> 'en'
 */
export function normalizeLanguage(candidate: string | undefined): SupportedLanguage {
  const matched = SUPPORTED_LANGUAGES.find((language) => language === candidate);
  return matched ?? DEFAULT_LANGUAGE;
}
