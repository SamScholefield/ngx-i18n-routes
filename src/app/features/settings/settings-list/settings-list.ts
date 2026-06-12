import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';
import { LocalizedRoutePipe } from '../../../localized-routing';

interface SettingRow {
  id: string;
  label: string;
}

@Component({
  selector: 'app-settings-list',
  imports: [RouterLink, TranslatePipe, LocalizedRoutePipe],
  template: `
    <header class="list-header">
      <h1>{{ 'settings.list.title' | translate }}</h1>
      <a
        class="primary-action"
        [routerLink]="[paths.FEATURE.SETTINGS, paths.SECTION.CREATE] | localizedRoute"
      >
        {{ 'settings.list.createAction' | translate }}
      </a>
    </header>
    <ul class="rows">
      @for (row of rows; track row.id) {
        <li>
          <span>{{ row.label }}</span>
          <a [routerLink]="[paths.FEATURE.SETTINGS, paths.SECTION.UPDATE, row.id] | localizedRoute">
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
export class SettingsList {
  protected readonly paths = APP_PATHS;
  protected readonly rows: SettingRow[] = [
    { id: '1', label: 'Profile' },
    { id: '2', label: 'Notifications' },
    { id: '3', label: 'Security' },
  ];
}
