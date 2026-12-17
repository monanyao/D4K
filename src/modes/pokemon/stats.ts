import type { Card } from '../../core/types';

/** Individual value and effort value used for every card (maximum IV, no EVs, neutral nature). */
const IV = 31;
const EV = 0;

/**
 * The official Pokémon stat formula (generation III onward) for a stat at a level:
 *   HP    = floor((2·B + IV + floor(EV/4)) · L / 100) + L + 10
 *   other = floor((2·B + IV + floor(EV/4)) · L / 100) + 5
 */
export function statAtLevel(base: number, level: number, isHp: boolean): number {
  const core = Math.floor(((2 * base + IV + Math.floor(EV / 4)) * level) / 100);
  return isHp ? core + level + 10 : core + 5;
}

/** The six stats of a card at a level (HP, Attack, Defense, Sp. Atk, Sp. Def, Speed). */
export function levelStats(card: Card, level: number): number[] {
  return ((card.data?.stats ?? []) as number[]).map((b, i) => statAtLevel(b, level, i === 0));
}

/** A card's score at a round (0-based): the total of its stats at level = round + 1. */
export const cardScore = (card: Card, round = 0): number => levelStats(card, round + 1).reduce((a, b) => a + b, 0);
