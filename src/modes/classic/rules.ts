import type { Card, Locale, RoundResult } from '../../core/types';
import { classicCardLabel, pokerName, pointsText } from './i18n';

export const CLASSIC_RULES = [
  { id: 'poker', nameKey: 'rule.poker', descKey: 'rule.poker.desc' },
  { id: 'card', nameKey: 'rule.card', descKey: 'rule.card.desc' },
  { id: 'hand', nameKey: 'rule.hand', descKey: 'rule.hand.desc' },
] as const;

const FACE: Record<string, number> = { A: 14, K: 13, Q: 12, J: 11 };
const JOKER_COLOR = 'JOKER-1'; // the coloured (red) joker

/** Biggest Card / Biggest Hand value: 2..10, J 11, Q 12, K 13, A 14, plain joker 15, coloured joker 16. */
export function cardValue(card: Card): number {
  if (card.rank === 'JOKER') return card.id === JOKER_COLOR ? 16 : 15;
  return FACE[card.rank] ?? Number(card.rank);
}

const winnersOf = (scores: number[]): number[] => {
  const top = Math.max(...scores);
  return scores.flatMap((s, i) => (s === top ? [i] : []));
};

/** Poker categories, weakest → strongest. */
export const POKER_CATEGORIES = ['high', 'pair', 'twoPair', 'trips', 'straight', 'flush', 'fullHouse', 'quads', 'straightFlush'] as const;

/** Best poker hand obtainable from the cards (best five when there are more). Jokers are not used. Higher vector wins. */
export function pokerScore(cards: Card[]): number[] {
  const real = cards.filter((c) => c.suit !== null);
  const rankOf = (c: Card) => cardValue(c);
  const counts = new Map<number, number>();
  const bySuit = new Map<string, Set<number>>();
  for (const c of real) {
    const r = rankOf(c);
    counts.set(r, (counts.get(r) ?? 0) + 1);
    if (!bySuit.has(c.suit!)) bySuit.set(c.suit!, new Set());
    bySuit.get(c.suit!)!.add(r);
  }
  const desc = (a: number, b: number) => b - a;
  const ranks = [...counts.keys()].sort(desc);
  const topRun = (set: Set<number>): number => {
    // highest card of the best 5-run, Ace also counts low (A-2-3-4-5 → 5); 0 if none
    const has = (r: number) => set.has(r) || (r === 1 && set.has(14));
    for (let hi = 14; hi >= 5; hi--) if ([0, 1, 2, 3, 4].every((k) => has(hi - k))) return hi;
    return 0;
  };
  const takeKickers = (exclude: number[], n: number) => ranks.filter((r) => !exclude.includes(r)).slice(0, n);

  let sf = 0;
  let flush: number[] = [];
  for (const set of bySuit.values()) {
    sf = Math.max(sf, topRun(set));
    if (set.size >= 5) {
      const top5 = [...set].sort(desc).slice(0, 5);
      if (flush.length === 0 || cmp(top5, flush) > 0) flush = top5;
    }
  }
  if (sf) return [8, sf];
  const quad = ranks.find((r) => counts.get(r)! >= 4);
  if (quad !== undefined) return [7, quad, ...takeKickers([quad], 1)];
  const trips = ranks.filter((r) => counts.get(r)! >= 3);
  const t = trips[0];
  if (t !== undefined) {
    const p = ranks.find((r) => r !== t && counts.get(r)! >= 2);
    if (p !== undefined) return [6, t, p];
  }
  if (flush.length) return [5, ...flush];
  const run = topRun(new Set(ranks));
  if (run) return [4, run];
  if (t !== undefined) return [3, t, ...takeKickers([t], 2)];
  const pairs = ranks.filter((r) => counts.get(r)! >= 2);
  if (pairs.length >= 2) return [2, pairs[0], pairs[1], ...takeKickers([pairs[0], pairs[1]], 1)];
  if (pairs.length === 1) return [1, pairs[0], ...takeKickers([pairs[0]], 3)];
  return [0, ...ranks.slice(0, 5)];
}

function cmp(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function evaluateClassic(ruleId: string, hands: Card[][], locale: Locale): RoundResult {
  if (ruleId === 'poker') {
    const scores = hands.map(pokerScore);
    const best = scores.reduce((a, b) => (cmp(b, a) > 0 ? b : a));
    return {
      winners: scores.flatMap((s, i) => (cmp(s, best) === 0 ? [i] : [])),
      details: scores.map((s) => pokerName(POKER_CATEGORIES[s[0]], locale)),
    };
  }
  if (ruleId === 'card') {
    const bestCards = hands.map((h) => h.reduce<Card | null>((b, c) => (b === null || cardValue(c) > cardValue(b) ? c : b), null));
    const scores = bestCards.map((c) => (c ? cardValue(c) : 0));
    return { winners: winnersOf(scores), details: bestCards.map((c) => (c ? classicCardLabel(c, locale) : '')) };
  }
  if (ruleId === 'hand') {
    const scores = hands.map((h) => h.reduce((s, c) => s + cardValue(c), 0));
    return { winners: winnersOf(scores), details: scores.map((s) => pointsText(s, locale)) };
  }
  throw new Error(`Unknown rule: ${ruleId}`);
}
