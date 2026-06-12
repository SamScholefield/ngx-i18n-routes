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

  it('matches the canonical spelling and consumes exactly one segment', () => {
    const result = matcher(segments('users', 'create'), null!, null!);
    expect(result?.consumed.map((s) => s.path)).toEqual(['users']);
  });

  it('matches every language spelling', () => {
    const result = matcher(segments('benutzer'), null!, null!);
    expect(result?.consumed.map((s) => s.path)).toEqual(['benutzer']);
  });

  it('rejects other segments', () => {
    expect(matcher(segments('erstellen'), null!, null!)).toBeNull();
    expect(matcher(segments('123'), null!, null!)).toBeNull();
  });

  it('rejects an empty segment list', () => {
    expect(matcher([], null!, null!)).toBeNull();
  });
});
