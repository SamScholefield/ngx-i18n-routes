import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';
import { AuthState } from '../auth-state';

@Component({
  selector: 'app-login',
  imports: [TranslatePipe],
  template: `
    <section class="login-card">
      <h1>{{ 'login.title' | translate }}</h1>
      <form (submit)="onSubmit($event)">
        <label>
          {{ 'login.nameLabel' | translate }}
          <input
            type="text"
            name="name"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
            required
            autocomplete="off"
          />
        </label>
        <button type="submit" [disabled]="name().trim().length === 0">
          {{ 'login.submit' | translate }}
        </button>
      </form>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .login-card {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 2rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      min-width: 320px;
    }
    h1 { margin: 0; font-size: 1.5rem; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: 0.25rem; }
    input { padding: 0.5rem; font: inherit; }
    button { padding: 0.5rem 1rem; font: inherit; cursor: pointer; }
    button[disabled] { cursor: not-allowed; opacity: 0.6; }
  `,
})
export class Login {
  private readonly authState = inject(AuthState);
  private readonly router = inject(Router);

  readonly name = signal('');

  onSubmit(event: Event): void {
    event.preventDefault();
    const trimmed = this.name().trim();
    if (trimmed.length === 0) {
      return;
    }
    this.authState.signIn(trimmed);
    this.router.navigateByUrl(APP_PATHS.ROOT);
  }
}
