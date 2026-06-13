import { APP_PATHS } from '../../app.paths';
import { featureRoutes } from '../../shared/feature/feature-routes';

export const ROLES_ROUTES = featureRoutes(APP_PATHS.FEATURE.ROLES, [
  { id: '1', label: 'Administrator' },
  { id: '2', label: 'Editor' },
  { id: '3', label: 'Viewer' },
]);
