import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedRoutePipe } from 'ngx-i18n-routes';

import { APP_PATHS } from '../../../app.paths';
import { PageComponent } from '../../../shared/page/page';

@Component({
  selector: 'app-audit-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe, PageComponent],
  template: `
    <app-page
      [title]="'audit.list.title' | translate"
      [subtitle]="'audit.list.subtitle' | translate"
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
export class AuditList {
  protected readonly feature = APP_PATHS.FEATURE.AUDIT;
  protected readonly section = APP_PATHS.SECTION;
  protected readonly rows = [
    { id: '1', label: 'Role created' },
    { id: '2', label: 'User invited' },
    { id: '3', label: 'License assigned' },
  ];
}
