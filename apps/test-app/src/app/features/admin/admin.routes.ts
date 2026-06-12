import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { formDeactivateGuard } from '../../core/guards/form-deactivate.guard';
import { createLocalizedSegmentMatcher } from '../../localized-routing';
import { FormMode } from '../../shared/form-mode';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin.outlet').then((m) => m.AdminOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      {
        matcher: createLocalizedSegmentMatcher('list'),
        data: { i18nToken: 'list' },
        loadComponent: () => import('./admin-list/admin-list').then((m) => m.AdminList),
      },
      {
        matcher: createLocalizedSegmentMatcher('create'),
        data: { i18nToken: 'create', formMode: FormMode.CREATE },
        loadComponent: () => import('./admin-form/admin-form').then((m) => m.AdminForm),
        canDeactivate: [formDeactivateGuard],
      },
      {
        matcher: createLocalizedSegmentMatcher('edit'),
        data: { i18nToken: 'edit', formMode: FormMode.UPDATE },
        children: [
          {
            path: ':adminId',
            loadComponent: () => import('./admin-form/admin-form').then((m) => m.AdminForm),
            canDeactivate: [formDeactivateGuard],
          },
        ],
      },
    ],
  },
];
