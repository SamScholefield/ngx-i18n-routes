import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Self-contained feature outlet — hosts the audit list/detail child routes. */
@Component({
  selector: 'app-audit-feature-outlet',
  template: `<router-outlet />`,
  imports: [RouterOutlet],
})
export class AuditFeatureOutlet {}
