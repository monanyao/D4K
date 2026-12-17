import { shuffle } from './shuffle';
import type { GameMode, Session } from './types';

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
  const hands = Array.from({ length: players }, (_, p) => cards.slice(p * perPlayer, (p + 1) * perPlayer));
  return { modeId, players, perPlayer, deckSize: deck.length, hands };
}

/** Tapping the focused card puts it back (null); tapping any other card focuses it instead. */
export const toggleFocus = (current: number | null, tapped: number): number | null => (current === tapped ? null : tapped);
