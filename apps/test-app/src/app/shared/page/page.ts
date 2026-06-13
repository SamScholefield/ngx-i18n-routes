import { Component, input } from '@angular/core';

/**
 * page.ts
 * ---------------------------------------------------------------------------
 * Shared page template (`<app-page>`). Every demo page wraps its content in
 * this so the page heading, spacing, and entrance motion are defined once
 * instead of copy-pasted into each feature component.
 *
 * Slots:
 *   - `[pageActions]` — optional controls rendered on the right of the heading.
 *   - default         — the page body.
 *
 * @example
 * <app-page [title]="'users.list.title' | translate"
 *           [subtitle]="'users.list.subtitle' | translate">
 *   ...body...
 * </app-page>
 * ---------------------------------------------------------------------------
 */
@Component({
  selector: 'app-page',
  template: `
    <header class="page-head">
      <div class="page-head__text">
        <h1 class="page-title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-sub">{{ subtitle() }}</p>
        }
      </div>
      <div class="page-head__actions">
        <ng-content select="[pageActions]" />
      </div>
    </header>
    <div class="page-body">
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 880px;
      margin: 0 auto;
      padding: var(--space-8) var(--space-5) var(--space-6);
    }
    .page-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-5);
      padding-bottom: var(--space-5);
      margin-bottom: var(--space-5);
      border-bottom: 1px solid var(--line);
    }
    .page-title {
      font-size: clamp(2rem, 1.4rem + 2.4vw, 3rem);
    }
    .page-sub {
      margin: var(--space-2) 0 0;
      color: var(--ink-soft);
      max-width: 52ch;
    }
    .page-head__actions {
      flex-shrink: 0;
    }
  `,
})
export class PageComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
