import { provideHttpClient } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideLocalizedRouteAnnouncer } from 'ngx-i18n-routes';

import { routes } from './app.routes';
import { routing } from './core/i18n/localized-routing';
import { TITLE_SEPARATOR, TranslatedTitleStrategy } from './core/i18n/translated-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideTranslateService({
      fallbackLang: 'en',
      loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
    }),
    // The entire adapter: bridge the library's active language to ngx-translate.
    // The library owns the language value (synchronous, persisted, detected from
    // the entry URL before first paint); this just activates the text for it.
    routing.provide(() => {
      const translate = inject(TranslateService);
      return (language) => translate.use(language);
    }),
    // Route titles are translation keys; this strategy translates them. The
    // library re-runs it on every language switch.
    { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
    // Accessibility: announce page changes and language switches to assistive
    // tech, in a polite live region the library adds to the page. It announces
    // the document title; here just the page's own part of it.
    provideLocalizedRouteAnnouncer({
      message: ({ title }) => title.split(TITLE_SEPARATOR)[0],
    }),
  ],
};
