import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Self-contained feature outlet — hosts the users list/detail child routes. */
@Component({
  selector: 'app-users-feature-outlet',
  template: `<router-outlet />`,
  imports: [RouterOutlet],
})
export class UsersFeatureOutlet {}
