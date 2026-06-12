/**
 * language-detection.ts
 * ---------------------------------------------------------------------------
 * Detects which language a URL is written in by scoring its segments against
 * the dictionary. Used at application start so the app boots in the language
 * of the entry URL (deep link, refresh, shared link) instead of booting in the
 * default language and then visibly hot-swapping.
 * ---------------------------------------------------------------------------
 */

import {
  DEFAULT_LANGUAGE,
  ROUTE_SEGMENT_DICTIONARY,
  listRouteSegmentTokens,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
} from './route-segment-dictionary';

/**
 * Infers the language of a URL path by counting, for each language, how many
 * of the path's segments match that language's spellings.
 *
 * Ties and "no evidence" both fall back to `fallbackLanguage`. Dynamic
 * parameter values (ids, slugs) simply contribute no votes, which is fine.
 *
 * Note: because the canonical token name often equals the default-language
 * spelling, a fully canonical URL scores for the default language — the
 * intended behaviour.
 *
 * @param urlPath - The path portion of the URL, for example
 *                  `/benutzer/erstellen` (query string and fragment are
 *                  ignored if present).
 * @param fallbackLanguage - Language to return when detection is inconclusive.
 * @returns The most likely language of the URL.
 *
 * @example
 * detectLanguageFromUrl('/benutzer/erstellen', 'en'); // -> 'de'
 * detectLanguageFromUrl('/user/create', 'en');        // -> 'en'
 * detectLanguageFromUrl('/benutzer/123', 'en');       // -> 'de' (id ignored)
 * detectLanguageFromUrl('/', 'en');                   // -> 'en' (no evidence)
 */
export function detectLanguageFromUrl(
  urlPath: string,
  fallbackLanguage: SupportedLanguage = DEFAULT_LANGUAGE,
): SupportedLanguage {
  const pathWithoutQuery = urlPath.split('?')[0].split('#')[0];

  const spellingsInUrl = pathWithoutQuery
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => safelyDecode(segment));

  const votesByLanguage = new Map<SupportedLanguage, number>();
  for (const language of SUPPORTED_LANGUAGES) {
    votesByLanguage.set(language, 0);
  }

  for (const spelling of spellingsInUrl) {
    for (const token of listRouteSegmentTokens()) {
      for (const language of SUPPORTED_LANGUAGES) {
        if (ROUTE_SEGMENT_DICTIONARY[token][language] === spelling) {
          votesByLanguage.set(language, (votesByLanguage.get(language) ?? 0) + 1);
        }
      }
    }
  }

  return pickWinningLanguage(votesByLanguage, fallbackLanguage);
}

/**
 * Picks the language with the strictly highest vote count.
 *
 * @param votesByLanguage - Vote tally per language.
 * @param fallbackLanguage - Returned on a zero score or a tie.
 * @returns The clear winner, or the fallback when there is none.
 */
function pickWinningLanguage(
  votesByLanguage: ReadonlyMap<SupportedLanguage, number>,
  fallbackLanguage: SupportedLanguage,
): SupportedLanguage {
  let winningLanguage: SupportedLanguage = fallbackLanguage;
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

  return highestVotes > 0 && winnerIsUnique ? winningLanguage : fallbackLanguage;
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
