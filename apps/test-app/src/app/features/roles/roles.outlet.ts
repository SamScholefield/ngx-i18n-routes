import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Self-contained feature outlet — hosts the roles list/detail child routes. */
@Component({
  selector: 'app-roles-feature-outlet',
  template: `<router-outlet />`,
  imports: [RouterOutlet],
})
export class RolesFeatureOutlet {}
