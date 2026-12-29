import { describe, expect, it } from 'vitest';
import vi from '@/core/i18n/locales/vi/navigation.json';
import en from '@/core/i18n/locales/en/navigation.json';
import { findActiveHref, NAV_ZONES } from '../navData';

describe('findActiveHref', () => {
  it('picks the most specific entry', () => {
    expect(findActiveHref('/kanji/search')).toBe('/kanji/search');
    expect(findActiveHref('/vocabulary/jlpt-n5')).toBe('/vocabulary/jlpt-n5');
    expect(findActiveHref('/classroom/12')).toBe('/classroom');
    expect(findActiveHref('/kanjipro')).toBe('/kanjipro');
    expect(findActiveHref('/hoc-tap')).toBe('/hoc-tap');
    expect(findActiveHref('/lo-trinh')).toBe('/lo-trinh');
    expect(findActiveHref('/khoa-hoc')).toBe('/khoa-hoc');
  });

  it('only matches home exactly', () => {
    expect(findActiveHref('/')).toBe('/');
    expect(findActiveHref('/form/abc')).toBeUndefined();
  });
});

describe('menu labels', () => {
  const keys = NAV_ZONES.flatMap(zone => [
    zone.labelKey,
    ...zone.columns
      .flat()
      .flatMap(g => [g.titleKey, ...g.links.map(l => l.labelKey)]),
  ]);

  it.each([
    ['vi', vi.menu],
    ['en', en.menu],
  ])('exist in %s', (_locale, menu) => {
    expect(keys.filter(key => !(key in menu))).toEqual([]);
  });
});
