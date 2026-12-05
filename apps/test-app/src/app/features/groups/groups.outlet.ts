import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Self-contained feature outlet — hosts the groups list/detail child routes. */
@Component({
  selector: 'app-groups-feature-outlet',
  template: `<router-outlet />`,
  imports: [RouterOutlet],
})
export class GroupsFeatureOutlet {}
