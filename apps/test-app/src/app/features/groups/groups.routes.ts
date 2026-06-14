import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';

const FEATURE = APP_PATHS.FEATURE.GROUPS;

export const GROUPS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./groups.outlet').then((m) => m.GroupsFeatureOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      routing.route('list', {
        data: { feature: FEATURE, titleKey: `${FEATURE}.list.title` },
        loadComponent: () => import('./groups-list/groups-list').then((m) => m.GroupsList),
      }),
      routing.route('detail', {
        children: [
          {
            path: ':id',
            data: { feature: FEATURE, titleKey: `${FEATURE}.detail.title` },
            loadComponent: () =>
              import('./groups-detail/groups-detail').then((m) => m.GroupsDetail),
          },
        ],
      }),
    ],
  },
];
