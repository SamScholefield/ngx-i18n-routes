import { APP_PATHS } from '../../app.paths';
import { featureRoutes } from '../../shared/feature/feature-routes';

export const AUDIT_ROUTES = featureRoutes(APP_PATHS.FEATURE.AUDIT, [
  { id: '1', label: 'Role created' },
  { id: '2', label: 'User invited' },
  { id: '3', label: 'License assigned' },
]);
