import { provideHttpClient } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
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
import { firstValueFrom } from 'rxjs';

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
    // Hold the first paint until the texts of the starting language are here.
    // The library has the language itself in place before the first paint, but
    // the texts come over the network. Drawn before they arrive, the page is
    // empty, or in the fallback language when that file happens to be faster.
    provideAppInitializer(() => {
      const translate = inject(TranslateService);
      const startingLanguage = routing.injectLanguage().current();
      // A failed download must not keep the app from starting.
      return firstValueFrom(translate.use(startingLanguage)).catch(() => undefined);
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
