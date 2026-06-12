/**
 * adapters/ngx-translate-language-provider.ts
 * ---------------------------------------------------------------------------
 * LanguageProvider adapter for @ngx-translate/core.
 *
 * Import this file ONLY if your app uses ngx-translate — it imports
 * `@ngx-translate/core`, so pulling it into an app that doesn't have that
 * package installed would fail the build. (This is why the adapters are not
 * re-exported from the module barrel.)
 *
 * Usage:
 *   provideLocalizedRouting(NgxTranslateLanguageProvider)
 * ---------------------------------------------------------------------------
 */

import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { map, Observable } from 'rxjs';

import { LanguageProvider } from '../language-provider';
import { normalizeLanguage, SupportedLanguage } from '../route-segment-dictionary';

/**
 * Bridges ngx-translate's `TranslateService` to the module's
 * {@link LanguageProvider} contract.
 */
@Injectable()
export class NgxTranslateLanguageProvider implements LanguageProvider {
  private readonly translateService = inject(TranslateService);

  /** Emits the normalized language on each ngx-translate `onLangChange`. */
  readonly languageChanges: Observable<SupportedLanguage> =
    this.translateService.onLangChange.pipe(map((event) => normalizeLanguage(event.lang)));

  /** @inheritdoc */
  getCurrentLanguage(): SupportedLanguage {
    return normalizeLanguage(this.translateService.currentLang);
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
