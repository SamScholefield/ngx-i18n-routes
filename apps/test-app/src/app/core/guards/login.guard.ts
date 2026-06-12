import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { APP_PATHS } from '../../app.paths';
import { AuthState } from '../auth/auth-state';

export const loginGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authState = inject(AuthState);

  return authState.checkAuth().pipe(
    map((user) =>
      user === null ? true : router.createUrlTree([APP_PATHS.FEATURE.USERS]),
    ),
  );
};
