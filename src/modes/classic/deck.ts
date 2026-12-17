import type { Card } from '../../core/types';

export const SUITS = ['C', 'D', 'H', 'S'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Suit = (typeof SUITS)[number];

/** Exactly 54 Classic cards: 52 standard + 2 distinct Jokers. A fresh array every call. */
export function createClassicDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUITS) for (const rank of RANKS) cards.push({ id: `${rank}${suit}`, rank, suit });
  cards.push({ id: 'JOKER-1', rank: 'JOKER', suit: null });
  cards.push({ id: 'JOKER-2', rank: 'JOKER', suit: null });
  return cards;
}
