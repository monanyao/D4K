import { en, type Catalog } from './en';
import { zhCN } from './zh-CN';
import { nb } from './nb';
import type { Locale } from '../core/types';

export const LOCALES: readonly Locale[] = ['en', 'zh-CN', 'nb'];

export const catalogs: Record<Locale, Catalog> = { en, 'zh-CN': zhCN, nb };

/** Each language is labelled in its own language. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', 'zh-CN': '中文', nb: 'Norsk' };

export const DEFAULT_LOCALE: Locale = 'en';

/** First match wins: zh* → zh-CN; nb/nn/no* → nb; en* → en; otherwise en. */
export function detectLocale(languages: readonly string[] | undefined): Locale {
  for (const raw of languages ?? []) {
    const l = raw.toLowerCase();
    if (l.startsWith('zh')) return 'zh-CN';
    if (l === 'nb' || l.startsWith('nb-') || l === 'nn' || l.startsWith('nn-') || l === 'no' || l.startsWith('no-')) return 'nb';
    if (l.startsWith('en')) return 'en';
  }
  return DEFAULT_LOCALE;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}
