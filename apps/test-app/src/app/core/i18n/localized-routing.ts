/**
 * localized-routing.ts
 * ---------------------------------------------------------------------------
 * The app's entire localized-routing config. The library does the rest:
 *   - `routing.route(token, …)` in route files (token named once),
 *   - `routing.provide(activator)` in app.config.ts,
 *   - `routing.injectLanguage()` anywhere for the active language, typed with
 *     the languages below.
 *
 * `defaultLanguage` defaults to the first supported language; persistence
 * (localStorage) and `<html lang>` sync are on by default.
 * ---------------------------------------------------------------------------
 */

import { createLocalizedRouting, RouteSegmentDictionary } from 'ngx-i18n-routes';

export type SupportedLanguage = 'en' | 'de';

const dictionary = {
  // Feature roots
  roles: { en: 'roles', de: 'rollen' },
  users: { en: 'users', de: 'benutzer' },
  groups: { en: 'groups', de: 'gruppen' },
  licensing: { en: 'licensing', de: 'lizenzierung' },
  audit: { en: 'audit', de: 'protokoll' },

  // Sections
  list: { en: 'list', de: 'alle' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<SupportedLanguage>;

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
});
