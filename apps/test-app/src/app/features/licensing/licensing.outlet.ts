import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Self-contained feature outlet — hosts the licensing list/detail child routes. */
@Component({
  selector: 'app-licensing-feature-outlet',
  template: `<router-outlet />`,
  imports: [RouterOutlet],
})
export class LicensingFeatureOutlet {}
