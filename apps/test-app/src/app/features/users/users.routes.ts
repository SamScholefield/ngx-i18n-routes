import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';

const FEATURE = APP_PATHS.FEATURE.USERS;

export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./users.outlet').then((m) => m.UsersFeatureOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      routing.route('list', {
        data: { feature: FEATURE, titleKey: `${FEATURE}.list.title` },
        loadComponent: () => import('./users-list/users-list').then((m) => m.UsersList),
      }),
      routing.route('detail', {
        children: [
          {
            path: ':id',
            data: { feature: FEATURE, titleKey: `${FEATURE}.detail.title` },
            loadComponent: () => import('./users-detail/users-detail').then((m) => m.UsersDetail),
          },
        ],
      }),
    ],
  },
];
