import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { LanguageProvider } from 'ngx-i18n-routes';

import { LanguageService } from './language.service';
import { SupportedLanguage } from './route-dictionary';

/**
 * App-level adapter for the localized-routing `LANGUAGE_PROVIDER` port.
 *
 * Replaces the library's `NgxTranslateLanguageProvider`. The difference: this
 * adapter reads the active language from {@link LanguageService} (a synchronous,
 * persisted signal) instead of from `TranslateService.currentLang`, which lags
 * behind a switch by however long the translation JSON takes to fetch.
 *
 * Keeping the adapter at the app level (not inside the package)
 * preserves the library's port/adapter design while letting us control the
 * persistence + override semantics for this app.
 */
@Injectable()
export class AppLanguageProvider implements LanguageProvider<SupportedLanguage> {
  private readonly languageService = inject(LanguageService);
  private readonly translate = inject(TranslateService);

  readonly languageChanges: Observable<SupportedLanguage> = this.languageService.changes;

  getCurrentLanguage(): SupportedLanguage {
    return this.languageService.current();
  }

  registerAndActivate(
    supportedLanguages: readonly SupportedLanguage[],
    initialLanguage: SupportedLanguage,
  ): void {
    this.translate.addLangs([...supportedLanguages]);
    this.translate.setFallbackLang('en');
    this.languageService.bootstrap(initialLanguage);
  }
}
