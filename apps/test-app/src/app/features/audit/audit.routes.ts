import { Routes } from '@angular/router';

import { APP_PATHS } from '../../app.paths';
import { routing } from '../../core/i18n/localized-routing';

const FEATURE = APP_PATHS.FEATURE.AUDIT;

export const AUDIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./audit.outlet').then((m) => m.AuditFeatureOutlet),
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.SECTION.LIST },
      routing.route('list', {
        data: { feature: FEATURE, titleKey: `${FEATURE}.list.title` },
        loadComponent: () => import('./audit-list/audit-list').then((m) => m.AuditList),
      }),
      routing.route('detail', {
        children: [
          {
            path: ':id',
            data: { feature: FEATURE, titleKey: `${FEATURE}.detail.title` },
            loadComponent: () => import('./audit-detail/audit-detail').then((m) => m.AuditDetail),
          },
        ],
      }),
    ],
  },
];
