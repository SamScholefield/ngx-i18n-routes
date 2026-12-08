import { UrlSegment } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { createLocalizedSegmentMatcher } from './localized-route-matcher';
import { RouteSegmentDictionary } from './localized-routing-config';

const dictionary: RouteSegmentDictionary<'en' | 'de'> = {
  users: { en: 'users', de: 'benutzer' },
  create: { en: 'create', de: 'erstellen' },
};

function segments(...paths: string[]): UrlSegment[] {
  return paths.map((path) => new UrlSegment(path, {}));
}

describe('createLocalizedSegmentMatcher', () => {
  const matcher = createLocalizedSegmentMatcher('users', dictionary);
  // The matcher only reads the segments; the segment group and route are unused.
  const match = (...paths: string[]) => matcher(segments(...paths), null as never, null as never);

  it('matches the canonical spelling and consumes exactly one segment', () => {
    const result = match('users', 'create');
    expect(result?.consumed.map((s) => s.path)).toEqual(['users']);
  });

  it('matches every language spelling', () => {
    const result = match('benutzer');
    expect(result?.consumed.map((s) => s.path)).toEqual(['benutzer']);
  });

  it('rejects other segments', () => {
    expect(match('erstellen')).toBeNull();
    expect(match('123')).toBeNull();
  });

  it('is case-sensitive, as the router is for a plain path', () => {
    expect(match('Users')).toBeNull();
    expect(match('BENUTZER')).toBeNull();
  });

  it('rejects an empty segment list', () => {
    expect(match()).toBeNull();
  });
});
