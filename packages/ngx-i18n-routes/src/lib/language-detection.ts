/**
 * language-detection.ts
 * ---------------------------------------------------------------------------
 * Detects which language a URL is written in by scoring its segments against
 * the dictionary. Used at application start so the app boots in the language
 * of the entry URL (deep link, refresh, shared link) instead of booting in the
 * default language and then visibly hot-swapping.
 * ---------------------------------------------------------------------------
 */

import { LocalizedRoutingConfig } from './localized-routing-config';
import { listRouteSegmentTokens } from './route-segment-dictionary';

/**
 * Infers the language of a URL path by counting, for each language, how many
 * of the path's segments match that language's spellings.
 *
 * Ties and "no evidence" both fall back to `fallbackLanguage` (the config's
 * default language unless overridden). Dynamic parameter values (ids, slugs)
 * simply contribute no votes, which is fine.
 *
 * Note: because the canonical token name often equals the default-language
 * spelling, a fully canonical URL scores for the default language — the
 * intended behaviour.
 *
 * @param urlPath - The path portion of the URL, for example
 *                  `/benutzer/erstellen` (query string, fragment and matrix
 *                  parameters such as `;sort=name` are ignored if present).
 * @param config - The consumer's localized routing configuration.
 * @param fallbackLanguage - Language to return when detection is inconclusive.
 *                           Defaults to `config.defaultLanguage`.
 * @returns The most likely language of the URL.
 *
 * @example
 * detectLanguageFromUrl('/benutzer/erstellen', config); // -> 'de'
 * detectLanguageFromUrl('/user/create', config);        // -> 'en'
 * detectLanguageFromUrl('/benutzer/123', config);       // -> 'de' (id ignored)
 * detectLanguageFromUrl('/benutzer;sort=name', config); // -> 'de' (matrix parameter ignored)
 * detectLanguageFromUrl('/', config);                   // -> 'en' (no evidence)
 */
export function detectLanguageFromUrl<TLanguage extends string>(
  urlPath: string,
  config: LocalizedRoutingConfig<TLanguage>,
  fallbackLanguage: TLanguage = config.defaultLanguage,
): TLanguage {
  return identifyLanguageFromUrl(urlPath, config) ?? fallbackLanguage;
}

/**
 * The language a URL is written in, or `null` when its spelling does not point
 * to exactly one: no segment is a known spelling (`/`, `/42`), or two
 * languages match equally often.
 *
 * {@link detectLanguageFromUrl} is this with a fallback. Startup uses this one
 * directly, because "the URL does not say" is where the next source of the
 * starting language takes over.
 *
 * @param urlPath - The path portion of the URL.
 * @param config - The consumer's localized routing configuration.
 */
export function identifyLanguageFromUrl<TLanguage extends string>(
  urlPath: string,
  config: Pick<LocalizedRoutingConfig<TLanguage>, 'supportedLanguages' | 'dictionary'>,
): TLanguage | null {
  const pathWithoutQuery = urlPath.split('?')[0].split('#')[0];

  const spellingsInUrl = pathWithoutQuery
    .split('/')
    // Matrix parameters (`;key=value`) belong to a segment but are not part of
    // its spelling.
    .map((segment) => segment.split(';')[0])
    .filter((segment) => segment.length > 0)
    .map((segment) => safelyDecode(segment));

  const votesByLanguage = new Map<TLanguage, number>();
  for (const language of config.supportedLanguages) {
    votesByLanguage.set(language, 0);
  }

  for (const spelling of spellingsInUrl) {
    for (const token of listRouteSegmentTokens(config.dictionary)) {
      for (const language of config.supportedLanguages) {
        if (config.dictionary[token][language] === spelling) {
          votesByLanguage.set(language, (votesByLanguage.get(language) ?? 0) + 1);
        }
      }
    }
  }

  return pickWinningLanguage(votesByLanguage);
}

/**
 * Picks the language with the strictly highest vote count.
 *
 * @param votesByLanguage - Vote tally per language.
 * @returns The clear winner, or `null` on a zero score or a tie.
 */
function pickWinningLanguage<TLanguage extends string>(
  votesByLanguage: ReadonlyMap<TLanguage, number>,
): TLanguage | null {
  let winningLanguage: TLanguage | null = null;
  let highestVotes = 0;
  let winnerIsUnique = false;

  for (const [language, votes] of votesByLanguage) {
    if (votes > highestVotes) {
      highestVotes = votes;
      winningLanguage = language;
      winnerIsUnique = true;
    } else if (votes === highestVotes && votes > 0) {
      winnerIsUnique = false;
    }
  }

  return highestVotes > 0 && winnerIsUnique ? winningLanguage : null;
}

/**
 * Decodes a percent-encoded URL segment, returning the original on failure
 * (a malformed sequence should never throw out of detection).
 *
 * @param segment - One raw URL segment.
 * @returns The decoded segment, or the input unchanged if decoding fails.
 */
function safelyDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
