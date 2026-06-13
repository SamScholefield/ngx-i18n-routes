import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LocalizedLanguage } from 'ngx-i18n-routes';

import { LocalizedRouteAnnouncer } from './core/a11y/localized-route-announcer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  // Eagerly construct the library's language store so the persisted/detected
  // language is reflected onto <html lang> before any lazy layout renders.
  private readonly language = inject(LocalizedLanguage);

  // Announce route changes and language hot-swaps for assistive tech. Started
  // from the root so it is subscribed before the first navigation completes.
  private readonly announcer = inject(LocalizedRouteAnnouncer);

  constructor() {
    this.announcer.start();
  }
}
