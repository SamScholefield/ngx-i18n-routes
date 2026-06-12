import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { provideLocalizedRouting } from 'ngx-i18n-routes';

import { routes } from './app.routes';
import { AppLanguageProvider } from './core/i18n/app-language.provider';
import { LOCALIZED_ROUTING_APP_CONFIG } from './core/i18n/route-dictionary';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // Note: no defaultLanguage here — provideLocalizedRouting detects the
    // language from the entry URL and calls translate.use() before first paint.
    provideTranslateService({
      fallbackLang: 'en',
      loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
    }),
    // AppLanguageProvider (not the library's NgxTranslateLanguageProvider) so
    // the URL service reads the language from LanguageService (synchronous,
    // persisted) instead of translate.currentLang (lags behind translate.use).
    provideLocalizedRouting(AppLanguageProvider, LOCALIZED_ROUTING_APP_CONFIG),
  ],
};
