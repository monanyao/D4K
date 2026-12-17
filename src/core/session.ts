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
  return { modeId, count, cards, index: 0, finished: false };
}

/** Advance; after the last card the session becomes finished and never reveals another card. */
export function nextCard(s: Session): Session {
  if (s.finished) return s;
  if (s.index < s.cards.length - 1) return { ...s, index: s.index + 1 };
  return { ...s, finished: true };
}

export function prevCard(s: Session): Session {
  if (s.finished) return { ...s, finished: false };
  return { ...s, index: Math.max(0, s.index - 1) };
}
