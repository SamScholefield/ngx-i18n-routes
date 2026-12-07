/**
 * localized-route-state.ts
 * ---------------------------------------------------------------------------
 * Which localized route is active, expressed in canonical tokens rather than
 * in the URL's spelling.
 *
 * `routerLinkActive` compares against `Router.url`. Under the default
 * `'replace'` strategy a language switch rewrites the address bar without a
 * navigation, so `Router.url` keeps the old spelling and `routerLinkActive`
 * goes stale. The tokens of the matched route do not depend on the spelling at
 * all: they change on navigation and stay the same across a language switch.
 * ---------------------------------------------------------------------------
 */

import { inject, Injectable, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { readActiveTokens } from './localized-url-builder';

/**
 * The active localized route. Get it from `routing.injectRouteState()`.
 *
 * @typeParam TToken - the dictionary's token names.
 */
export interface LocalizedRouteState<TToken extends string = string> {
  /**
   * The canonical tokens of the matched route, outermost first: `['users',
   * 'detail']` on `/users/detail/42` and on `/benutzer/details/42` alike.
   * Levels without a token (parameters, plain paths) are not listed.
   *
   * It changes when a navigation ends on another route, and keeps its value
   * (the same array) across a language switch.
   */
  readonly activeTokens: Signal<readonly TToken[]>;

  /**
   * Whether the matched route starts with the given tokens. Use it where you
   * would use `routerLinkActive`: `isActive('users')` is true on every page
   * under the `users` level, in any language.
   *
   * It reads {@link activeTokens}, so a template binding that calls it follows
   * navigation.
   *
   * @example
   * <a [class.active]="routeState.isActive('users')" ...>
   */
  isActive(...tokens: readonly TToken[]): boolean;
}

/** Two token lists are the same when they hold the same tokens in the same order. */
function sameTokens(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((token, index) => token === b[index]);
}

/**
 * The one implementation behind every `routing.injectRouteState()`. The tokens
 * on the routes are the dictionary's own (`routing.route()` wrote them), which
 * is what `TToken` stands for.
 */
@Injectable({ providedIn: 'root' })
export class LocalizedRouteStateService<TToken extends string = string>
  implements LocalizedRouteState<TToken>
{
  private readonly router = inject(Router);

  readonly activeTokens: Signal<readonly TToken[]> = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.readTokens()),
    ),
    // The service may be created after the app has navigated.
    { initialValue: this.readTokens(), equal: sameTokens },
  );

  private readTokens(): readonly TToken[] {
    return readActiveTokens(this.router) as TToken[];
  }

  isActive(...tokens: readonly TToken[]): boolean {
    const active = this.activeTokens();
    return (
      tokens.length <= active.length && tokens.every((token, index) => token === active[index])
    );
  }
}
