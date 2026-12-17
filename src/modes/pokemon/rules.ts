import type { Card, Locale, RoundResult, RuleDef } from '../../core/types';
import { pointsText, pokemonName } from './i18n';
import { cardScore } from './stats';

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

export function evaluatePokemon(ruleId: string, hands: Card[][], locale: Locale, round = 0): RoundResult {
  if (ruleId === 'card') {
    const bestIdx = hands.map((h) => h.reduce((b, c, i) => (cardScore(c, round) > cardScore(h[b], round) ? i : b), 0));
    const scores = hands.map((h, p) => (h.length ? cardScore(h[bestIdx[p]], round) : 0));
    const winners = winnersOf(scores);
    return {
      winners,
      details: hands.map((h, p) => (h.length ? `${pokemonName(h[bestIdx[p]], locale)} (${pointsText(scores[p], locale)})` : '')),
      winning: only(winners, hands.length, (p) => (hands[p].length ? [bestIdx[p]] : [])),
    };
  }
  if (ruleId === 'hand') {
    const scores = hands.map((h) => h.reduce((s, c) => s + cardScore(c, round), 0));
    const winners = winnersOf(scores);
    return {
      winners,
      details: scores.map((s) => pointsText(s, locale)),
      winning: only(winners, hands.length, (p) => hands[p].map((_, i) => i)),
    };
  }
  throw new Error(`Unknown rule: ${ruleId}`);
}
