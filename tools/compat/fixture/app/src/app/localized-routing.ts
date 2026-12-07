import { createLocalizedRouting, RouteSegmentDictionary } from 'ngx-i18n-routes';

export type Language = 'en' | 'de';

const dictionary = {
  users: { en: 'users', de: 'benutzer' },
  all: { en: 'all', de: 'alle' },
  detail: { en: 'detail', de: 'details' },
} satisfies RouteSegmentDictionary<Language>;

export const routing = createLocalizedRouting({
  supportedLanguages: ['en', 'de'],
  dictionary,
});
