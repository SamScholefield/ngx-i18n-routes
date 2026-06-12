import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { LanguageService } from './core/i18n/language.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  // Eagerly construct LanguageService so the persisted language is applied to
  // TranslateService before any lazy layout (and its TranslatePipes) renders.
  private readonly languageService = inject(LanguageService);
}
