/**
 * ngx-translate-language.provider.ts
 * ---------------------------------------------------------------------------
 * LanguageProvider adapter for @ngx-translate/core.
 *
 * This is CONSUMER code: the ngx-i18n-routes package ships no adapter (it
 * depends on no i18n library). This file is the reference adapter for apps
 * that read the active language straight from `TranslateService`.
 *
 * Note: this app actually wires `AppLanguageProvider` instead, which reads the
 * language from the synchronous, persisted `LanguageService`. This adapter is
 * kept as the minimal example of bridging ngx-translate to the port.
 *
 * Usage:
 *   provideLocalizedRouting(NgxTranslateLanguageProvider, LOCALIZED_ROUTING_APP_CONFIG)
 * ---------------------------------------------------------------------------
 */

import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { map, Observable } from 'rxjs';
import { LanguageProvider, normalizeLanguage } from 'ngx-i18n-routes';

import { LOCALIZED_ROUTING_APP_CONFIG, SupportedLanguage } from './route-dictionary';

/**
 * Bridges ngx-translate's `TranslateService` to the package's
 * {@link LanguageProvider} contract.
 */
@Injectable()
export class NgxTranslateLanguageProvider implements LanguageProvider<SupportedLanguage> {
  private readonly translateService = inject(TranslateService);

  /** Emits the normalized language on each ngx-translate `onLangChange`. */
  readonly languageChanges: Observable<SupportedLanguage> = this.translateService.onLangChange.pipe(
    map((event) => normalizeLanguage(event.lang, LOCALIZED_ROUTING_APP_CONFIG)),
  );

  /** @inheritdoc */
  getCurrentLanguage(): SupportedLanguage {
    return normalizeLanguage(this.translateService.currentLang, LOCALIZED_ROUTING_APP_CONFIG);
  }

  /** @inheritdoc */
  registerAndActivate(
    supportedLanguages: readonly SupportedLanguage[],
    initialLanguage: SupportedLanguage,
  ): void {
    this.translateService.addLangs([...supportedLanguages]);
    this.translateService.setFallbackLang(initialLanguage);
    this.translateService.use(initialLanguage);
  }
}
