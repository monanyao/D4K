import { describe, expect, it } from 'vitest';
import { catalogs, detectLocale, interpolate, LOCALES } from './locales';
import { createClassicDeck } from '../modes/classic/deck';
import { classicCardLabel } from '../modes/classic/i18n';

describe('i18n', () => {
  it('catalogs have identical key sets and no empty strings', () => {
    const keys = Object.keys(catalogs.en).sort();
    for (const l of LOCALES) {
      expect(Object.keys(catalogs[l]).sort()).toEqual(keys);
      for (const v of Object.values(catalogs[l])) expect(v.trim()).not.toBe('');
    }
  });
  it('catalogs keep the same placeholders', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const l of LOCALES) for (const k of Object.keys(catalogs.en) as Array<keyof typeof catalogs.en>) expect(ph(catalogs[l][k])).toBe(ph(catalogs.en[k]));
  });
  it('detectLocale', () => {
    expect(detectLocale(['zh-CN'])).toBe('zh-CN');
    expect(detectLocale(['zh-TW'])).toBe('zh-CN');
    expect(detectLocale(['nb-NO'])).toBe('nb');
    expect(detectLocale(['nn'])).toBe('nb');
    expect(detectLocale(['no'])).toBe('nb');
    expect(detectLocale(['en-GB'])).toBe('en');
    expect(detectLocale(['fr-FR'])).toBe('en');
    expect(detectLocale(['fr', 'nb'])).toBe('nb');
    expect(detectLocale([])).toBe('en');
    expect(detectLocale(undefined)).toBe('en');
  });
  it('interpolates', () => {
    expect(interpolate('Card {i} of {n}', { i: 1, n: 5 })).toBe('Card 1 of 5');
  });
  it('every card has a non-empty unique label in every locale', () => {
    for (const l of LOCALES) {
      const labels = createClassicDeck().map((c) => classicCardLabel(c, l));
      expect(new Set(labels).size).toBe(54);
      labels.forEach((x) => expect(x.trim()).not.toBe(''));
    }
  });
  it('spot-checks card names', () => {
    const q = { id: 'QH', rank: 'Q', suit: 'H' };
    expect(classicCardLabel(q, 'en')).toBe('Queen of hearts');
    expect(classicCardLabel(q, 'zh-CN')).toBe('红桃Q');
    expect(classicCardLabel(q, 'nb')).toBe('Dame i hjerter');
  });
});
