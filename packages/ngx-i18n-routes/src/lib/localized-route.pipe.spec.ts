import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { LANGUAGE_PROVIDER, LanguageProvider } from './language-provider';
import { LocalizedRoutePipe } from './localized-route.pipe';
import { LOCALIZED_ROUTING_CONFIG, LocalizedRoutingConfig } from './localized-routing-config';

type TestLanguage = 'en' | 'de';

const config: LocalizedRoutingConfig<TestLanguage> = {
  supportedLanguages: ['en', 'de'],
  defaultLanguage: 'en',
  dictionary: {
    users: { en: 'users', de: 'benutzer' },
    create: { en: 'create', de: 'erstellen' },
  },
};

class FakeLanguageProvider implements LanguageProvider<TestLanguage> {
  current: TestLanguage = 'en';
  readonly languageChanges = new Subject<TestLanguage>();

  getCurrentLanguage(): TestLanguage {
    return this.current;
  }

  registerAndActivate(): void {
    // not exercised by the pipe
  }
}

describe('LocalizedRoutePipe', () => {
  let pipe: LocalizedRoutePipe;
  let languageProvider: FakeLanguageProvider;

  beforeEach(() => {
    languageProvider = new FakeLanguageProvider();
    TestBed.configureTestingModule({
      providers: [
        LocalizedRoutePipe,
        { provide: LANGUAGE_PROVIDER, useValue: languageProvider },
        { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
      ],
    });
    pipe = TestBed.inject(LocalizedRoutePipe);
  });

  it('translates tokens into the active language and prefixes "/"', () => {
    languageProvider.current = 'de';
    expect(pipe.transform(['users', 'create'])).toEqual(['/', 'benutzer', 'erstellen']);
  });

  it('passes dynamic parameter values through untouched', () => {
    languageProvider.current = 'de';
    expect(pipe.transform(['users', '123'])).toEqual(['/', 'benutzer', '123']);
  });

  it('re-translates when the language changes', () => {
    languageProvider.current = 'en';
    expect(pipe.transform(['users'])).toEqual(['/', 'users']);
    languageProvider.current = 'de';
    expect(pipe.transform(['users'])).toEqual(['/', 'benutzer']);
  });
});
