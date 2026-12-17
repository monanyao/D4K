import type { Card, Locale, RoundResult } from '../../core/types';
import { classicCardLabel, pokerName, pointsText } from './i18n';

export const CLASSIC_RULES = [
  { id: 'poker', nameKey: 'rule.poker', descKey: 'rule.poker.desc', fixedCards: 5 },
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

/** Best poker hand obtainable from the cards (best five when there are more). Jokers are not used. Higher score wins; `idx` are the cards that make it. */
export function pokerBest(cards: Card[]): { score: number[]; idx: number[] } {
  const byRank = new Map<number, number[]>(); // rank → card indexes
  const bySuit = new Map<string, Map<number, number>>(); // suit → rank → card index
  cards.forEach((c, i) => {
    if (c.suit === null) return;
    const r = cardValue(c);
    byRank.set(r, [...(byRank.get(r) ?? []), i]);
    if (!bySuit.has(c.suit)) bySuit.set(c.suit, new Map());
    bySuit.get(c.suit)!.set(r, i);
  });
  const desc = (a: number, b: number) => b - a;
  const ranks = [...byRank.keys()].sort(desc);
  const n = (r: number) => byRank.get(r)!.length;
  const first = (r: number) => byRank.get(r)![0];
  const all = (r: number, k: number) => byRank.get(r)!.slice(0, k);
  const kick = (exclude: number[], k: number) => ranks.filter((r) => !exclude.includes(r)).slice(0, k);
  // highest card of the best 5-run among the given ranks (Ace also low → 5); 0 if none
  const topRun = (has: (r: number) => boolean): number => {
    for (let hi = 14; hi >= 5; hi--) if ([0, 1, 2, 3, 4].every((k) => has(hi - k === 1 ? 14 : hi - k))) return hi;
    return 0;
  };
  const runRanks = (hi: number) => [0, 1, 2, 3, 4].map((k) => (hi - k === 1 ? 14 : hi - k));

  let sf = 0;
  let sfSuit = '';
  let flush: number[] = [];
  let flushSuit = '';
  for (const [suit, m] of bySuit) {
    const run = topRun((r) => m.has(r));
    if (run > sf) { sf = run; sfSuit = suit; }
    if (m.size >= 5) {
      const top5 = [...m.keys()].sort(desc).slice(0, 5);
      if (flush.length === 0 || cmp(top5, flush) > 0) { flush = top5; flushSuit = suit; }
    }
  }
  if (sf) return { score: [8, sf], idx: runRanks(sf).map((r) => bySuit.get(sfSuit)!.get(r)!) };
  const quad = ranks.find((r) => n(r) >= 4);
  if (quad !== undefined) {
    const k = kick([quad], 1);
    return { score: [7, quad, ...k], idx: [...all(quad, 4), ...k.map(first)] };
  }
  const t = ranks.find((r) => n(r) >= 3);
  if (t !== undefined) {
    const p = ranks.find((r) => r !== t && n(r) >= 2);
    if (p !== undefined) return { score: [6, t, p], idx: [...all(t, 3), ...all(p, 2)] };
  }
  if (flush.length) return { score: [5, ...flush], idx: flush.map((r) => bySuit.get(flushSuit)!.get(r)!) };
  const run = topRun((r) => byRank.has(r));
  if (run) return { score: [4, run], idx: runRanks(run).map(first) };
  if (t !== undefined) {
    const k = kick([t], 2);
    return { score: [3, t, ...k], idx: [...all(t, 3), ...k.map(first)] };
  }
  const pairs = ranks.filter((r) => n(r) >= 2);
  if (pairs.length >= 2) {
    const k = kick([pairs[0], pairs[1]], 1);
    return { score: [2, pairs[0], pairs[1], ...k], idx: [...all(pairs[0], 2), ...all(pairs[1], 2), ...k.map(first)] };
  }
  if (pairs.length === 1) {
    const k = kick([pairs[0]], 3);
    return { score: [1, pairs[0], ...k], idx: [...all(pairs[0], 2), ...k.map(first)] };
  }
  const top = ranks.slice(0, 5);
  return { score: [0, ...top], idx: top.slice(0, 1).map(first) }; // high card: the single best card
}

export const pokerScore = (cards: Card[]): number[] => pokerBest(cards).score;

function cmp(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const only = (winners: number[], n: number, pick: (p: number) => number[]): number[][] =>
  Array.from({ length: n }, (_, p) => (winners.includes(p) ? pick(p) : []));

export function evaluateClassic(ruleId: string, hands: Card[][], locale: Locale): RoundResult {
  if (ruleId === 'poker') {
    const best = hands.map(pokerBest);
    const top = best.reduce((a, b) => (cmp(b.score, a.score) > 0 ? b : a));
    const winners = best.flatMap((b, i) => (cmp(b.score, top.score) === 0 ? [i] : []));
    return {
      winners,
      details: best.map((b) => pokerName(POKER_CATEGORIES[b.score[0]], locale)),
      winning: only(winners, hands.length, (p) => best[p].idx),
    };
  }
  if (ruleId === 'card') {
    const bestIdx = hands.map((h) => h.reduce((b, c, i) => (cardValue(c) > cardValue(h[b]) ? i : b), 0));
    const scores = hands.map((h, p) => (h.length ? cardValue(h[bestIdx[p]]) : 0));
    const winners = winnersOf(scores);
    return {
      winners,
      details: hands.map((h, p) => (h.length ? classicCardLabel(h[bestIdx[p]], locale) : '')),
      winning: only(winners, hands.length, (p) => (hands[p].length ? [bestIdx[p]] : [])),
    };
  }
  if (ruleId === 'hand') {
    const scores = hands.map((h) => h.reduce((s, c) => s + cardValue(c), 0));
    const winners = winnersOf(scores);
    return {
      winners,
      details: scores.map((s) => pointsText(s, locale)),
      winning: only(winners, hands.length, (p) => hands[p].map((_, i) => i)), // the whole hand
    };
  }
  throw new Error(`Unknown rule: ${ruleId}`);
}
