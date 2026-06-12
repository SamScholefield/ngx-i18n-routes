import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { formDeactivateGuard } from '../../core/guards/form-deactivate.guard';
import { createLocalizedSegmentMatcher } from '../../localized-routing';
import { FormMode } from '../../shared/form-mode';

export const SETTINGS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./settings.outlet').then((m) => m.SettingsOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      {
        matcher: createLocalizedSegmentMatcher('list'),
        data: { i18nToken: 'list' },
        loadComponent: () => import('./settings-list/settings-list').then((m) => m.SettingsList),
      },
      {
        matcher: createLocalizedSegmentMatcher('create'),
        data: { i18nToken: 'create', formMode: FormMode.CREATE },
        loadComponent: () => import('./settings-form/settings-form').then((m) => m.SettingsForm),
        canDeactivate: [formDeactivateGuard],
      },
      {
        matcher: createLocalizedSegmentMatcher('edit'),
        data: { i18nToken: 'edit', formMode: FormMode.UPDATE },
        children: [
          {
            path: ':settingId',
            loadComponent: () =>
              import('./settings-form/settings-form').then((m) => m.SettingsForm),
            canDeactivate: [formDeactivateGuard],
          },
        ],
      },
    ],
  },
];
