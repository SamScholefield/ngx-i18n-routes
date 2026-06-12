import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-users-outlet',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class UsersOutlet {}
