/**
 * What the library does with the value the consumer's activator returns: a
 * promise or an observable stands for "the texts of this language are being
 * loaded".
 */

import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing';
import { ApplicationInitStatus, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import { testDictionary, TestLanguage, testRoutes } from '../testing/localized-test-app';
import { createLocalizedRouting } from './create-localized-routing';
import { LanguageActivator } from './language-activator';

/**
 * Starts the application's initializers with `activator`, the way a bootstrap
 * does, and returns at once: nothing is awaited here.
 */
function start(activator: LanguageActivator<TestLanguage>, startUrl = '/users/all') {
  const routing = createLocalizedRouting({
    supportedLanguages: ['en', 'de'],
    dictionary: testDictionary,
    persistence: false,
  });
  const handleError = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(testRoutes(routing)),
      routing.provide(() => activator),
      { provide: ErrorHandler, useValue: { handleError } },
      {
        provide: MOCK_PLATFORM_LOCATION_CONFIG,
        useValue: { startUrl: `http://_empty_${startUrl}` },
      },
    ],
  });
  // Angular starts the first component when this is done.
  const startup = TestBed.inject(ApplicationInitStatus);
  const language = TestBed.runInInjectionContext(() => routing.injectLanguage());
  return { startup, language, handleError };
}

/** Lets pending promise callbacks run. */
const microtasks = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('what the language activator returns', () => {
  beforeEach(() => localStorage.clear());

  it('can be anything: the type does not restrict it', () => {
    expectTypeOf<ReturnType<LanguageActivator>>().toBeUnknown();
  });

  describe('for the starting language', () => {
    it('a promise holds the start of the application until it resolves', async () => {
      let textsLoaded!: () => void;
      const { startup } = start(() => new Promise<void>((resolve) => (textsLoaded = resolve)));
      await microtasks();
      expect(startup.done).toBe(false);

      textsLoaded();
      await startup.donePromise;

      expect(startup.done).toBe(true);
    });

    it('an observable holds it until its first value', async () => {
      const texts = new Subject<object>();
      const { startup } = start(() => texts);
      await microtasks();
      expect(startup.done).toBe(false);

      texts.next({});
      await startup.donePromise;

      expect(startup.done).toBe(true);
    });

    it('an observable that completes without a value lets go as well', async () => {
      const texts = new Subject<object>();
      const { startup } = start(() => texts);

      texts.complete();
      await startup.donePromise;

      expect(startup.done).toBe(true);
    });

    it.each([
      ['nothing', undefined],
      // Transloco's `setActiveLang()` returns the service, for example.
      ['a value that is neither', { setActiveLang: () => undefined }],
    ])('%s holds nothing: the application starts at once', (_, returned) => {
      const { startup } = start(() => returned);

      // Without a wait: an application that loads nothing starts as before.
      expect(startup.done).toBe(true);
    });

    it('a rejected promise does not keep the application from starting, and is reported', async () => {
      const failure = new Error('de.json could not be loaded');
      const { startup, handleError } = start(() => Promise.reject(failure));

      await startup.donePromise;

      expect(startup.done).toBe(true);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
    });

    it('a failed observable does not either, and is reported', async () => {
      const failure = new Error('de.json could not be loaded');
      const { startup, handleError } = start(() => throwError(() => failure));

      await startup.donePromise;

      expect(startup.done).toBe(true);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
    });
  });

  describe('on a language switch', () => {
    it('holds nothing: the language and its event are there before the texts are', () => {
      const { language } = start(() => new Promise<void>(() => undefined));
      const changes: string[] = [];
      language.changes.subscribe((changed) => changes.push(changed));

      language.set('de');

      expect(language.current()).toBe('de');
      expect(changes).toEqual(['de']);
    });

    it('a rejected promise is reported, not left unhandled', async () => {
      const failure = new Error('de.json could not be loaded');
      const { language, handleError } = start((activated) =>
        activated === 'de' ? Promise.reject(failure) : undefined,
      );

      language.set('de');
      await microtasks();

      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
    });

    it('an observable is subscribed to, as it is for the starting language', async () => {
      // One that does its work when it is subscribed to, as an HTTP request does.
      const requested: string[] = [];
      const { language, startup } = start(
        (activated) =>
          new Observable<void>((subscriber) => {
            requested.push(activated);
            subscriber.complete();
          }),
      );
      await startup.donePromise;
      expect(requested).toEqual(['en']);

      language.set('de');

      expect(requested).toEqual(['en', 'de']);
    });

    it('a failed observable is reported', async () => {
      const failure = new Error('de.json could not be loaded');
      const { language, handleError } = start((activated) =>
        activated === 'de' ? throwError(() => failure) : undefined,
      );

      language.set('de');
      await microtasks();

      expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
    });
  });
});
