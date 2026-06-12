import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';
import { LocalizedRoutePipe } from '../../../localized-routing';

interface AdminRow {
  id: string;
  role: string;
}

@Component({
  selector: 'app-admin-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe],
  template: `
    <header class="list-header">
      <h1>{{ 'admin.list.title' | translate }}</h1>
      <a
        class="primary-action"
        [routerLink]="[paths.FEATURE.ADMIN, paths.SECTION.CREATE] | localizedRoute"
      >
        {{ 'admin.list.createAction' | translate }}
      </a>
    </header>
    <ul class="rows">
      @for (row of rows; track row.id) {
        <li>
          <span>{{ row.role }}</span>
          <a [routerLink]="[paths.FEATURE.ADMIN, paths.SECTION.UPDATE, row.id] | localizedRoute">
            {{ 'common.edit' | translate }}
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 1rem; }
    .list-header { display: flex; align-items: center; justify-content: space-between; }
    h1 { margin: 0; }
    .primary-action {
      padding: 0.5rem 0.75rem;
      background: #4040c0;
      color: #fff;
      border-radius: 4px;
      text-decoration: none;
    }
    .rows { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .rows li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 0.75rem;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
  `,
})
export class AdminList {
  protected readonly paths = APP_PATHS;
  protected readonly rows: AdminRow[] = [
    { id: '1', role: 'Owner' },
    { id: '2', role: 'Editor' },
    { id: '3', role: 'Viewer' },
  ];
}
