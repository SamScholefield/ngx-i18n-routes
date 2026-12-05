import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';

const FEATURE = APP_PATHS.FEATURE.ROLES;

export const ROLES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./roles.outlet').then((m) => m.RolesFeatureOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      routing.route('list', {
        data: { feature: FEATURE, titleKey: `${FEATURE}.list.title` },
        loadComponent: () => import('./roles-list/roles-list').then((m) => m.RolesList),
      }),
      routing.route('detail', {
        children: [
          {
            path: ':id',
            data: { feature: FEATURE, titleKey: `${FEATURE}.detail.title` },
            loadComponent: () => import('./roles-detail/roles-detail').then((m) => m.RolesDetail),
          },
        ],
      }),
    ],
  },
];
