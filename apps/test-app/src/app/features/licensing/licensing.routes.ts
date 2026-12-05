import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';

const FEATURE = APP_PATHS.FEATURE.LICENSING;

export const LICENSING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./licensing.outlet').then((m) => m.LicensingFeatureOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      routing.route('list', {
        data: { feature: FEATURE, titleKey: `${FEATURE}.list.title` },
        loadComponent: () =>
          import('./licensing-list/licensing-list').then((m) => m.LicensingList),
      }),
      routing.route('detail', {
        children: [
          {
            path: ':id',
            data: { feature: FEATURE, titleKey: `${FEATURE}.detail.title` },
            loadComponent: () =>
              import('./licensing-detail/licensing-detail').then((m) => m.LicensingDetail),
          },
        ],
      }),
    ],
  },
];
