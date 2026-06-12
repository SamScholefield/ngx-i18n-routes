import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { formDeactivateGuard } from '../../core/guards/form-deactivate.guard';
import { localizedMatcher } from '../../core/i18n/route-dictionary';
import { FormMode } from '../../shared/form-mode';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./users.outlet').then((m) => m.UsersOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      {
        matcher: localizedMatcher('list'),
        data: { i18nToken: 'list' },
        loadComponent: () => import('./users-list/users-list').then((m) => m.UsersList),
      },
      {
        matcher: localizedMatcher('create'),
        data: { i18nToken: 'create', formMode: FormMode.CREATE },
        loadComponent: () => import('./users-form/users-form').then((m) => m.UsersForm),
        canDeactivate: [formDeactivateGuard],
      },
      {
        matcher: localizedMatcher('edit'),
        data: { i18nToken: 'edit', formMode: FormMode.UPDATE },
        children: [
          {
            path: ':userId',
            loadComponent: () => import('./users-form/users-form').then((m) => m.UsersForm),
            canDeactivate: [formDeactivateGuard],
          },
        ],
      },
    ],
  },
];
