import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, TranslatePipe],
  template: `
    <main class="auth-main">
      <router-outlet />
    </main>
    <footer class="auth-footer">{{ 'app.name' | translate }}</footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .auth-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: auto;
      width: 100%;
      max-width: none;
    }
    .auth-footer {
      padding: 0.5rem 1.5rem;
      border-top: 1px solid #ddd;
      background: #fafafa;
      font-size: 0.85rem;
      color: #555;
      text-align: center;
    }
  `,
})
export class AuthLayout {}
