import { shuffle } from './shuffle';
import type { Card, GameMode, Session } from './types';

export type ModeLookup = (id: string) => GameMode | undefined;

/** Most cards each player can draw so that all players together never exceed the deck. */
export const maxPerPlayer = (mode: GameMode, players: number, deckSize: number): number =>
  Math.max(mode.minDraw, Math.min(mode.maxDraw, Math.floor(deckSize / Math.max(1, players))));

export function validateSetup(mode: GameMode, players: number, perPlayer: number, deckSize: number): void {
  if (!Number.isInteger(players) || players < mode.minPlayers || players > mode.maxPlayers) {
    throw new RangeError(`players must be an integer in ${mode.minPlayers}..${mode.maxPlayers}`);
  }
  const max = maxPerPlayer(mode, players, deckSize);
  if (!Number.isInteger(perPlayer) || perPlayer < mode.minDraw || perPlayer > max || players * perPlayer > deckSize) {
    throw new RangeError(`cards per player must be an integer in ${mode.minDraw}..${max}`);
  }
}

/** One fresh deck, one Fisher–Yates shuffle, then consecutive slices become each player's hand (no card twice). */
export function createSession(
  lookup: ModeLookup,
  modeId: string,
  players: number,
  perPlayer: number,
  randInt?: (max: number) => number,
): Session {
  const mode = lookup(modeId);
  if (!mode) throw new Error(`Unknown mode: ${modeId}`);
  const deck = mode.createDeck();
  const ids = new Set(deck.map((c) => c.id));
  if (ids.size !== deck.length) throw new Error(`Mode ${modeId} has duplicate card ids`);
  validateSetup(mode, players, perPlayer, deck.length);
  const cards = shuffle(deck, randInt);
  return { modeId, players, perPlayer, deckSize: deck.length, order: cards, round: 0, hands: dealRound(cards, players, perPlayer, 0) };
}

const dealRound = (cards: Card[], players: number, perPlayer: number, round: number): Card[][] =>
  Array.from({ length: players }, (_, p) => {
    const start = (round * players + p) * perPlayer;
    return cards.slice(start, start + perPlayer);
  });

/** Cards still in the deck before the current round's hands are drawn. */
export const cardsLeftAtRoundStart = (s: Session): number => s.deckSize - s.round * s.players * s.perPlayer;

/** The next round shuffles what is left of the deck and deals new hands from it; null when too few cards remain. */
export function nextRound(s: Session, randInt?: (max: number) => number): Session | null {
  if (cardsLeftAtRoundStart(s) - s.players * s.perPlayer < s.players * s.perPlayer) return null;
  const round = s.round + 1;
  const used = round * s.players * s.perPlayer; // cards of the finished rounds
  const order = [...s.order.slice(0, used), ...shuffle(s.order.slice(used), randInt)]; // the cards left are shuffled again
  return { ...s, round, order, hands: dealRound(order, s.players, s.perPlayer, round) };
}

/**
 * Tapping a popped card puts it back. Tapping another card pops it instead of a single popped card (switch),
 * or in addition to several (e.g. an automatically popped winning hand).
 */
export const toggleFocus = (current: number[], tapped: number): number[] =>
  current.includes(tapped) ? current.filter((i) => i !== tapped) : current.length <= 1 ? [tapped] : [...current, tapped];
