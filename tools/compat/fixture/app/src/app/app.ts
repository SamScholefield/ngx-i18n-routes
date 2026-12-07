import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { routing } from './localized-routing';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, LocalizedRoutePipe],
  template: `
    <nav>
      <a id="users-link" [routerLink]="['users', 'all'] | localizedRoute">Users</a>
      @for (code of language.supported; track code) {
        <button type="button" [attr.data-language]="code" (click)="language.set(code)">
          {{ code }}
        </button>
      }
    </nav>
    <router-outlet />
  `,
})
export class App {
  protected readonly language = routing.injectLanguage();
}
