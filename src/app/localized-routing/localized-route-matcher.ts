/**
 * localized-route-matcher.ts
 * ---------------------------------------------------------------------------
 * A custom `UrlMatcher` factory that makes a single route level accept the
 * segment in ANY supported language (plus the canonical token name).
 *
 * This is the piece that makes `/user/create` and `/benutzer/erstellen` both
 * resolve to the same component: each path level is matched by spelling-set
 * membership, not by an exact string.
 *
 * Why a matcher instead of `path: 'user'`?
 *   A fixed `path` string only matches that one spelling. A matcher can accept
 *   several spellings for the same logical level, which is exactly what
 *   language switching requires.
 * ---------------------------------------------------------------------------
 */

import { UrlMatcher, UrlMatchResult, UrlSegment } from '@angular/router';
import { getAcceptedSpellings, RouteSegmentToken } from './route-segment-dictionary';

/**
 * Builds a `UrlMatcher` for one translatable route level.
 *
 * The returned matcher consumes exactly ONE segment and succeeds when that
 * segment's spelling belongs to the token's accepted set (canonical name plus
 * every language). It deliberately does not capture any route parameter; keep
 * dynamic parameters on their own standard `path: ':name'` levels so that
 * Angular's component input binding continues to populate them automatically.
 *
 * Pair every matcher with `data: { i18nToken: '<sameToken>' }` on the route so
 * the URL builder can later recognise which levels to re-translate.
 *
 * @param token - The canonical token this level represents.
 * @returns A `UrlMatcher` suitable for the `matcher` field of a `Route`.
 *
 * @example
 * // Route configuration:
 * // {
 * //   matcher: createLocalizedSegmentMatcher('user'),
 * //   data: { i18nToken: 'user' },
 * //   children: [
 * //     { matcher: createLocalizedSegmentMatcher('create'),
 * //       data: { i18nToken: 'create' },
 * //       component: UserCreateComponent },
 * //     { path: ':userId', component: UserDetailComponent }, // standard param level
 * //     { path: '', component: UserListComponent },
 * //   ],
 * // }
 * //
 * // Resolution results:
 * //   /user/create         -> UserCreateComponent
 * //   /benutzer/erstellen  -> UserCreateComponent
 * //   /user/erstellen      -> UserCreateComponent  (mixed spellings still work)
 * //   /benutzer/123        -> UserDetailComponent  (userId = '123')
 * //   /benutzer            -> UserListComponent
 */
export function createLocalizedSegmentMatcher(token: RouteSegmentToken): UrlMatcher {
  const acceptedSpellings = getAcceptedSpellings(token);

  /**
   * The actual matcher invoked by the Angular router on every navigation.
   *
   * @param segments - The remaining unconsumed URL segments at this level.
   * @returns A match consuming one segment, or `null` to let the router try
   *          other routes.
   */
  return function matchLocalizedSegment(segments: UrlSegment[]): UrlMatchResult | null {
    const firstSegment = segments[0];

    if (firstSegment !== undefined && acceptedSpellings.has(firstSegment.path)) {
      // Consume only this one segment; children handle the rest.
      return { consumed: [firstSegment] };
    }

    // Not our segment — the router continues searching sibling routes.
    return null;
  };
}
