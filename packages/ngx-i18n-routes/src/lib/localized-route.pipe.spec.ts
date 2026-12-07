import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LANGUAGE_ACTIVATOR } from './language-activator';
import { LocalizedLanguage } from './localized-language';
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
  persistence: false,
};

describe('LocalizedRoutePipe', () => {
  let pipe: LocalizedRoutePipe;
  let language: LocalizedLanguage;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        LocalizedRoutePipe,
        { provide: LOCALIZED_ROUTING_CONFIG, useValue: config },
        { provide: LANGUAGE_ACTIVATOR, useValue: vi.fn() },
      ],
    });
    language = TestBed.inject(LocalizedLanguage);
    pipe = TestBed.inject(LocalizedRoutePipe);
  });

  it('translates tokens into the active language and prefixes "/"', () => {
    language.set('de');
    expect(pipe.transform(['users', 'create'])).toEqual(['/', 'benutzer', 'erstellen']);
  });

  it('passes dynamic parameter values through untouched', () => {
    language.set('de');
    expect(pipe.transform(['users', '123'])).toEqual(['/', 'benutzer', '123']);
  });

  it('re-translates when the language changes', () => {
    expect(pipe.transform(['users'])).toEqual(['/', 'users']);
    language.set('de');
    expect(pipe.transform(['users'])).toEqual(['/', 'benutzer']);
  });
});
