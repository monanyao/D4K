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
