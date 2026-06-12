import { Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { APP_PATHS } from '../../../app.paths';
import { FormMode, HasUnsavedChanges } from '../../../shared/form-mode';

@Component({
  selector: 'app-messages-form',
  imports: [TranslatePipe],
  template: `
    <header class="form-header">
      <h1>
        {{
          (formMode() === FormMode.CREATE
            ? 'messages.form.createTitle'
            : 'messages.form.editTitle'
          ) | translate
        }}
      </h1>
      @if (formMode() === FormMode.UPDATE) {
        <span class="id-badge">{{ 'common.id' | translate }}: {{ messageId() }}</span>
      }
    </header>
    <form (submit)="onSubmit($event)">
      <label>
        {{ 'messages.form.subjectLabel' | translate }}
        <input
          type="text"
          [value]="subject()"
          (input)="onSubjectInput($any($event.target).value)"
          autocomplete="off"
        />
      </label>
      <div class="actions">
        <button type="submit">{{ 'common.save' | translate }}</button>
        <button type="button" (click)="onCancel()">{{ 'common.cancel' | translate }}</button>
      </div>
    </form>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 1rem; max-width: 480px; }
    .form-header { display: flex; align-items: baseline; gap: 0.75rem; }
    h1 { margin: 0; }
    .id-badge { font-family: ui-monospace, SFMono-Regular, monospace; color: #555; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: 0.25rem; }
    input { padding: 0.5rem; font: inherit; }
    .actions { display: flex; gap: 0.5rem; }
    button { padding: 0.5rem 1rem; font: inherit; cursor: pointer; }
  `,
})
export class MessagesForm implements HasUnsavedChanges {
  private readonly router = inject(Router);

  readonly formMode = input.required<FormMode>();
  readonly messageId = input<string>();

  protected readonly FormMode = FormMode;
  protected readonly subject = signal('');
  private readonly dirty = signal(false);

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  protected onSubjectInput(value: string): void {
    this.subject.set(value);
    this.dirty.set(true);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.dirty.set(false);
    this.router.navigate(['/', APP_PATHS.FEATURE.MESSAGES, APP_PATHS.SECTION.LIST]);
  }

  protected onCancel(): void {
    this.router.navigate(['/', APP_PATHS.FEATURE.MESSAGES, APP_PATHS.SECTION.LIST]);
  }
}
