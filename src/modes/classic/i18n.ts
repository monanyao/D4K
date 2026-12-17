import type { Card, Locale } from '../../core/types';

type Names = {
  suits: Record<string, string>;
  ranks: Record<string, string>;
  jokers: Record<string, string>;
  pattern: (rank: string, suit: string) => string;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const names: Record<Locale, Names> = {
  en: {
    suits: { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' },
    ranks: { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' },
    jokers: { 'JOKER-1': 'Joker (red)', 'JOKER-2': 'Joker (black)' },
    pattern: (r, s) => cap(`${r} of ${s}`),
  },
  'zh-CN': {
    suits: { C: '梅花', D: '方块', H: '红桃', S: '黑桃' },
    ranks: {},
    jokers: { 'JOKER-1': '大王', 'JOKER-2': '小王' },
    pattern: (r, s) => `${s}${r}`,
  },
  nb: {
    suits: { C: 'kløver', D: 'ruter', H: 'hjerter', S: 'spar' },
    ranks: { A: 'ess', J: 'knekt', Q: 'dame', K: 'konge' },
    jokers: { 'JOKER-1': 'Joker (rød)', 'JOKER-2': 'Joker (svart)' },
    pattern: (r, s) => cap(`${r} i ${s}`),
  },
};

export function classicCardLabel(card: Card, locale: Locale): string {
  const n = names[locale];
  if (card.suit === null) return n.jokers[card.id] ?? card.id;
  return n.pattern(n.ranks[card.rank] ?? card.rank, n.suits[card.suit]);
}

const poker: Record<Locale, Record<string, string>> = {
  en: { high: 'High card', pair: 'Pair', twoPair: 'Two pair', trips: 'Three of a kind', straight: 'Straight', flush: 'Flush', fullHouse: 'Full house', quads: 'Four of a kind', straightFlush: 'Straight flush' },
  'zh-CN': { high: '高牌', pair: '一对', twoPair: '两对', trips: '三条', straight: '顺子', flush: '同花', fullHouse: '葫芦', quads: '四条', straightFlush: '同花顺' },
  nb: { high: 'Høyt kort', pair: 'Ett par', twoPair: 'To par', trips: 'Tre like', straight: 'Straight', flush: 'Flush', fullHouse: 'Hus', quads: 'Fire like', straightFlush: 'Straight flush' },
};
export const pokerName = (category: string, locale: Locale): string => poker[locale][category] ?? category;

const pts: Record<Locale, (n: string) => string> = { en: (n) => `${n} pts`, 'zh-CN': (n) => `${n}分`, nb: (n) => `${n} poeng` };
export const pointsText = (n: number, locale: Locale): string => pts[locale](new Intl.NumberFormat(locale).format(n));
