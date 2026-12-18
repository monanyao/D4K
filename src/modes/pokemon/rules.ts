import type { Card, Locale, RoundResult, RuleDef } from '../../core/types';
import { pointsText, pokemonName } from './i18n';
import { cardScore } from './stats';
import { typeMultiplier } from './types';

export const POKEMON_RULES: readonly RuleDef[] = [
  { id: 'card', nameKey: 'rule.card', descKey: 'rule.pk.card.desc' },
  { id: 'hand', nameKey: 'rule.hand', descKey: 'rule.pk.hand.desc' },
];


const winnersOf = (scores: number[]): number[] => {
  const top = Math.max(...scores);
  return scores.flatMap((s, i) => (s === top ? [i] : []));
};
const only = (winners: number[], n: number, pick: (p: number) => number[]): number[][] =>
  Array.from({ length: n }, (_, p) => (winners.includes(p) ? pick(p) : []));

const typesOf = (c: Card): readonly string[] => (c.data?.types ?? []) as string[];
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 1);
const r2 = (x: number): number => Math.round(x * 100) / 100;
const fmtNum = (x: number, locale: Locale): string => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(x);

/** Average multiplier of a card against the given opponent cards (type advantages and disadvantages). */
export const averageMultiplier = (card: Card, opponents: Card[]): number => mean(opponents.map((o) => typeMultiplier(typesOf(card), typesOf(o))));

/**
 * Scores include type effectiveness. Biggest card: each player's strongest card (highest level score) is multiplied by its
 * average type multiplier against the other players' strongest cards. Biggest hand: every card's score is multiplied by its
 * average multiplier against all the cards of the other players and the results are added up.
 */
export function evaluatePokemon(ruleId: string, hands: Card[][], locale: Locale, round = 0): RoundResult {
  const n = hands.length;
  if (ruleId === 'card') {
    const bestIdx = hands.map((h) => h.reduce((b, c, i) => (cardScore(c, round) > cardScore(h[b], round) ? i : b), 0));
    const champs = hands.map((h, p) => h[bestIdx[p]]);
    const base = champs.map((c) => (c ? cardScore(c, round) : 0));
    const mult = champs.map((c, p) => (c ? mean(champs.filter((o, q) => q !== p && o).map((o) => typeMultiplier(typesOf(c), typesOf(o)))) : 1));
    const eff = base.map((b, p) => r2(b * mult[p]));
    const winners = winnersOf(eff);
    return {
      winners,
      details: champs.map((c, p) => (c ? `${pokemonName(c, locale)}: ${fmtNum(base[p], locale)} × ${fmtNum(r2(mult[p]), locale)} = ${fmtNum(eff[p], locale)}` : '')),
      winning: only(winners, n, (p) => (hands[p].length ? [bestIdx[p]] : [])),
    };
  }
  if (ruleId === 'hand') {
    const base = hands.map((h) => h.reduce((s, c) => s + cardScore(c, round), 0));
    const eff = hands.map((h, p) => {
      const others = hands.filter((_, q) => q !== p).flat();
      return r2(h.reduce((s, c) => s + cardScore(c, round) * averageMultiplier(c, others), 0));
    });
    const winners = winnersOf(eff);
    return {
      winners,
      details: eff.map((e, p) => `${fmtNum(base[p], locale)} → ${pointsText(e, locale)}`),
      winning: only(winners, n, (p) => hands[p].map((_, i) => i)),
    };
  }
  throw new Error(`Unknown rule: ${ruleId}`);
}
