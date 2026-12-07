/**
 * localized-url-builder.ts
 * ---------------------------------------------------------------------------
 * Rebuilds the URL that is currently active, but spelled in a chosen language.
 *
 * It walks the activated route snapshot from the root down the primary outlet,
 * re-translating every level that carries an `i18nToken` and passing every
 * other level (dynamic parameters, untranslated segments) through verbatim.
 * Matrix parameters stay on the segment they were written on, and the query
 * parameters and the fragment are preserved exactly.
 * ---------------------------------------------------------------------------
 */

import { ActivatedRouteSnapshot, Router, UrlSegment, UrlTree } from '@angular/router';

import { RouteSegmentDictionary } from './localized-routing-config';
import { translateSegment } from './route-segment-dictionary';

/**
 * The `data` key used to tag a route level with the canonical token whose
 * spelling should be swapped when the language changes. Must match the value
 * passed to {@link createLocalizedSegmentMatcher} for the same level.
 */
export const I18N_TOKEN_DATA_KEY = 'i18nToken';

/**
 * Reads the `i18nToken` for a snapshot from its ROUTE CONFIG data rather than
 * the snapshot's resolved data.
 *
 * This matters: `snapshot.data` inherits parent data by default, so a child
 * without its own token could wrongly appear to have its parent's token.
 * `routeConfig.data` is the data declared on that exact route level only.
 *
 * @param snapshot - One activated route snapshot (one path level).
 * @returns The token declared on that level, or `undefined` if it is not a
 *          translatable level.
 */
function readTokenForLevel(snapshot: ActivatedRouteSnapshot): string | undefined {
  const levelData = snapshot.routeConfig?.data;
  const token = levelData?.[I18N_TOKEN_DATA_KEY];
  return typeof token === 'string' ? token : undefined;
}

/**
 * The canonical tokens of the route the router is on, outermost first: the
 * token of every level of the primary-outlet chain that has one.
 *
 * @param router - The application router.
 * @returns For example `['users', 'detail']` on `/benutzer/details/42`.
 */
export function readActiveTokens(router: Router): string[] {
  const tokens: string[] = [];
  let currentNode: ActivatedRouteSnapshot | null = router.routerState.snapshot.root;
  while (currentNode !== null) {
    const token = readTokenForLevel(currentNode);
    if (token !== undefined) {
      tokens.push(token);
    }
    currentNode = currentNode.firstChild;
  }
  return tokens;
}

/**
 * One entry of the command list handed to `router.createUrlTree`: a path
 * segment, or an object holding the matrix parameters of the segment before it.
 */
type UrlCommand = string | Record<string, string>;

/**
 * Appends one segment to the command list, followed by its matrix parameters
 * (`;key=value`) when it has any, so they survive the rebuild.
 *
 * @param commands - The command list being built.
 * @param path - The path to write for this segment (possibly re-spelled).
 * @param source - The segment as it appears in the active URL.
 */
function pushSegment(commands: UrlCommand[], path: string, source: UrlSegment): void {
  commands.push(path);
  if (Object.keys(source.parameters).length > 0) {
    commands.push({ ...source.parameters });
  }
}

/**
 * Builds a `UrlTree` for the current location, re-spelled in `targetLanguage`.
 *
 * Translatable levels (those tagged with an `i18nToken`) are replaced with the
 * target-language spelling; all other segments — including dynamic parameter
 * values such as a user id — are copied unchanged. Matrix parameters, the
 * query parameters and the fragment are carried over so nothing is lost.
 *
 * @param router - The application router (provides the activated snapshot and
 *                 a `createUrlTree` factory).
 * @param targetLanguage - The language to spell the rebuilt URL in.
 * @param dictionary - The consumer's route segment dictionary.
 * @returns A `UrlTree` representing the same destination in the target language.
 *
 * @example
 * // Active URL: /user/123?tab=orders#summary  (English, userId = 123)
 * const germanTree = buildLocalizedUrlTree(router, 'de', dictionary);
 * router.serializeUrl(germanTree);
 * // -> '/benutzer/123?tab=orders#summary'
 * //    ('user' -> 'benutzer'; the id, query and fragment are untouched)
 */
export function buildLocalizedUrlTree(
  router: Router,
  targetLanguage: string,
  dictionary: RouteSegmentDictionary,
): UrlTree {
  const commands: UrlCommand[] = [];

  // Walk down the primary-outlet chain of the activated route snapshot.
  let currentNode: ActivatedRouteSnapshot | null = router.routerState.snapshot.root;

  while (currentNode !== null) {
    const token = readTokenForLevel(currentNode);
    const segmentsAtThisLevel = currentNode.url;

    if (segmentsAtThisLevel.length > 0) {
      if (token !== undefined) {
        // Translatable level: replace its (single) segment with the spelling.
        pushSegment(
          commands,
          translateSegment(token, targetLanguage, dictionary),
          segmentsAtThisLevel[0],
        );
      } else {
        // Non-translatable level (parameter or plain segment): copy verbatim.
        for (const segment of segmentsAtThisLevel) {
          pushSegment(commands, segment.path, segment);
        }
      }
    }

    currentNode = currentNode.firstChild;
  }

  // Preserve the current query parameters and fragment.
  const currentTree = router.parseUrl(router.url);

  return router.createUrlTree(['/', ...commands], {
    queryParams: currentTree.queryParams,
    fragment: currentTree.fragment ?? undefined,
  });
}
