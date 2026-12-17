import { shuffle } from './shuffle';
import type { GameMode, Session } from './types';

export type ModeLookup = (id: string) => GameMode | undefined;

/** Validates a count against a mode's bounds and deck size. */
export function validateCount(count: number, mode: GameMode, deckSize: number): void {
  const max = Math.min(mode.maxDraw, deckSize);
  if (!Number.isInteger(count) || count < mode.minDraw || count > max) {
    throw new RangeError(`count must be an integer in ${mode.minDraw}..${max}`);
  }
}

export function createSession(
  lookup: ModeLookup,
  modeId: string,
  count: number,
  randInt?: (max: number) => number,
): Session {
  const mode = lookup(modeId);
  if (!mode) throw new Error(`Unknown mode: ${modeId}`);
  const deck = mode.createDeck();
  const ids = new Set(deck.map((c) => c.id));
  if (ids.size !== deck.length) throw new Error(`Mode ${modeId} has duplicate card ids`);
  validateCount(count, mode, deck.length);
  const cards = shuffle(deck, randInt).slice(0, count);
  return { modeId, count, cards, drawn: 0 };
}

/** Draw the next card from the deck; once the deck is empty nothing more is ever revealed. */
export function drawCard(s: Session): Session {
  return s.drawn >= s.cards.length ? s : { ...s, drawn: s.drawn + 1 };
}

export const remaining = (s: Session): number => s.cards.length - s.drawn;
export const isFinished = (s: Session): boolean => s.drawn >= s.cards.length;
export const currentCard = (s: Session) => (s.drawn > 0 ? s.cards[s.drawn - 1] : null);
