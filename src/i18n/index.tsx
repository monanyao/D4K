import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Locale } from '../core/types';
import { catalogs, detectLocale, interpolate, LOCALE_NAMES } from './locales';
import type { Catalog } from './en';

export type TFn = (key: keyof Catalog, params?: Record<string, string | number>) => string;

type I18n = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: TFn;
  /** Picks `<base>.one` / `<base>.other` using Intl.PluralRules and formats {n}. */
  tn: (base: 'dial', n: number) => string;
  fmt: (n: number) => string;
  announcement: string;
};

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(
    () => initial ?? detectLocale(typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []),
  );
  const [announcement, setAnnouncement] = useState('');

  const t: TFn = useCallback((key, params) => interpolate(catalogs[locale][key], params), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = catalogs[locale]['app.title'];
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    setAnnouncement(interpolate(catalogs[l]['lang.changed'], { name: LOCALE_NAMES[l] }));
  }, []);

  const value = useMemo<I18n>(() => {
    const nf = new Intl.NumberFormat(locale);
    const pr = new Intl.PluralRules(locale);
    return {
      locale,
      setLocale,
      t,
      fmt: (n) => nf.format(n),
      tn: (base, n) => t(`${base}.${pr.select(n) === 'one' ? 'one' : 'other'}`, { n: nf.format(n) }),
      announcement,
    };
  }, [locale, setLocale, t, announcement]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
