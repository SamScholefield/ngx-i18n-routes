import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

/** Between the page's own title and the application's name. */
export const TITLE_SEPARATOR = ' · ';

/**
 * translated-title.strategy.ts
 * ---------------------------------------------------------------------------
 * Titles each page in the active language. A route's `title` holds a
 * translation KEY (`users.list.title`), and this strategy translates it.
 *
 * The router calls `updateTitle` after every navigation. The localized-routing
 * library calls it again after every language switch, which is what keeps the
 * title right under the default `'replace'` strategy, where a switch does not
 * navigate. Nothing else is needed here for that.
 *
 * A switch may still be loading its translation file when this runs, so the
 * text is resolved asynchronously: `translate.get()` waits for the file.
 * ---------------------------------------------------------------------------
 */
@Injectable()
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly translate = inject(TranslateService);
  private readonly title = inject(Title);

  /** Only the latest request may write the title: an earlier language's file can arrive late. */
  private latestRequest = 0;

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const request = ++this.latestRequest;
    const titleKey = this.buildTitle(snapshot);

    let leaf = snapshot.root;
    while (leaf.firstChild) {
      leaf = leaf.firstChild;
    }
    // Detail pages carry the record's id, so the title matches the heading.
    const id = leaf.params['id'] as string | undefined;

    const keys = titleKey === undefined ? ['app.name'] : [titleKey, 'app.name'];
    this.translate.get(keys).subscribe((translations: Record<string, string>) => {
      if (request !== this.latestRequest) {
        return;
      }
      const appName = translations['app.name'];
      if (titleKey === undefined) {
        this.title.setTitle(appName);
        return;
      }
      const pageTitle = id ? `${translations[titleKey]} #${id}` : translations[titleKey];
      this.title.setTitle(`${pageTitle}${TITLE_SEPARATOR}${appName}`);
    });
  }
}
