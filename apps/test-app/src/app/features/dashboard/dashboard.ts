import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { PageComponent } from '../../shared/page/page';

@Component({
  selector: 'app-dashboard',
  imports: [TranslatePipe, PageComponent],
  template: `
    <app-page
      [title]="'dashboard.hero.title' | translate"
      [subtitle]="'dashboard.hero.subtitle' | translate"
    >
      <section class="feature-grid" [attr.aria-label]="'dashboard.features' | translate">
        @for (card of cards; track card.titleKey) {
          <article class="card">
            <h2 class="card__label">{{ card.titleKey | translate }}</h2>
            <p class="card__desc">{{ card.descKey | translate }}</p>
          </article>
        }
      </section>

      <section class="quickstart">
        <h2 class="quickstart__heading">{{ 'dashboard.quickstart.title' | translate }}</h2>
        <pre class="quickstart__code"><code>{{ 'dashboard.quickstart.code' | translate }}</code></pre>
      </section>
    </app-page>
  `,
  styles: `
    .feature-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-6);
    }
    .card {
      border: 1px solid var(--line);
      border-radius: var(--radius-md);
      padding: var(--space-4) var(--space-5);
    }
    .card__label {
      font-family: var(--font-mono);
      font-size: 0.82rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      margin: 0 0 var(--space-2);
    }
    .card__desc {
      font-size: 0.88rem;
      color: var(--ink-soft);
      line-height: 1.5;
      margin: 0;
    }
    .quickstart {
      border-top: 1px solid var(--line);
      padding-top: var(--space-5);
    }
    .quickstart__heading {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0 0 var(--space-3);
    }
    .quickstart__code {
      background: var(--paper-raised);
      border: 1px solid var(--line);
      border-radius: var(--radius-md);
      padding: var(--space-4) var(--space-5);
      font-family: var(--font-mono);
      font-size: 0.82rem;
      line-height: 1.65;
      overflow-x: auto;
      margin: 0;
      white-space: pre;
    }
  `,
})
export class Dashboard {
  protected readonly cards = [
    { titleKey: 'dashboard.cards.localizedUrls.title', descKey: 'dashboard.cards.localizedUrls.desc' },
    { titleKey: 'dashboard.cards.inPlaceSwitching.title', descKey: 'dashboard.cards.inPlaceSwitching.desc' },
    { titleKey: 'dashboard.cards.deepLinkDetection.title', descKey: 'dashboard.cards.deepLinkDetection.desc' },
    { titleKey: 'dashboard.cards.i18nAgnostic.title', descKey: 'dashboard.cards.i18nAgnostic.desc' },
    { titleKey: 'dashboard.cards.signalBased.title', descKey: 'dashboard.cards.signalBased.desc' },
    { titleKey: 'dashboard.cards.smallFootprint.title', descKey: 'dashboard.cards.smallFootprint.desc' },
  ];
}
