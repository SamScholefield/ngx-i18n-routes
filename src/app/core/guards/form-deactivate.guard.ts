import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { HasUnsavedChanges } from '../../shared/form-mode';

export const formDeactivateGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }
  const translate = inject(TranslateService);
  return window.confirm(translate.instant('form.discardChangesConfirm'));
};
