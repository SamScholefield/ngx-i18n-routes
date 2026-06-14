import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-licensing-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page
      [title]="'licensing.list.title' | translate"
      [subtitle]="'licensing.list.subtitle' | translate"
    >
      <ul class="rows card">
        @for (row of rows; track row.id) {
          <li>
            <a class="row-link" [routerLink]="[feature, section.DETAIL, row.id] | localizedRoute">
              <span class="row-link__label">{{ row.label }}</span>
              <span class="row-link__meta">
                <span class="chip">#{{ row.id }}</span>
                <span class="row-link__arrow" aria-hidden="true">→</span>
              </span>
            </a>
          </li>
        }
      </ul>
    </app-page>
  `,
  styles: `
    .row-link__arrow {
      color: var(--accent);
    }
  `,
})
export class LicensingList {
  protected readonly feature = APP_PATHS.FEATURE.LICENSING;
  protected readonly section = APP_PATHS.SECTION;
  protected readonly rows = [
    { id: '1', label: 'Enterprise' },
    { id: '2', label: 'Team' },
    { id: '3', label: 'Trial' },
  ];
}
