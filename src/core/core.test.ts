import { describe, expect, it } from 'vitest';
import { secureRandomInt, shuffle } from './shuffle';
import { createSession, nextCard, prevCard } from './session';
import { getMode } from '../modes/registry';
import { createClassicDeck } from '../modes/classic/deck';
import type { GameMode } from './types';

describe('shuffle', () => {
  it('returns a permutation and does not mutate input', () => {
    const input = Array.from({ length: 54 }, (_, i) => i);
    const copy = input.slice();
    const out = shuffle(input);
    expect(input).toEqual(copy);
    expect([...out].sort((a, b) => a - b)).toEqual(copy);
  });
  it('is deterministic for a stubbed rng (reverses with max-1 picks)', () => {
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });
  it('secureRandomInt stays in range and rejects bad input', () => {
    for (let i = 0; i < 1000; i++) expect(secureRandomInt(7)).toBeLessThan(7);
    expect(() => secureRandomInt(0)).toThrow();
  });
  it('is roughly uniform', () => {
    const counts = Array(5).fill(0);
    for (let i = 0; i < 20000; i++) counts[secureRandomInt(5)]++;
    for (const c of counts) expect(Math.abs(c - 4000)).toBeLessThan(400);
  });
});

describe('classic deck', () => {
  const deck = createClassicDeck();
  it('has exactly 54 unique cards: 52 standard + 2 jokers', () => {
    expect(deck).toHaveLength(54);
    expect(new Set(deck.map((c) => c.id)).size).toBe(54);
    expect(deck.filter((c) => c.suit === null)).toHaveLength(2);
    expect(deck.filter((c) => c.suit !== null)).toHaveLength(52);
  });
  it('has 13 ranks in each of 4 suits', () => {
    for (const s of ['C', 'D', 'H', 'S']) expect(deck.filter((c) => c.suit === s)).toHaveLength(13);
  });
});

describe('session', () => {
  it('draws N distinct cards for every N in 1..54', () => {
    for (let n = 1; n <= 54; n++) {
      const s = createSession(getMode, 'classic', n);
      expect(s.cards).toHaveLength(n);
      expect(new Set(s.cards.map((c) => c.id)).size).toBe(n);
      expect(s.index).toBe(0);
    }
  });
  it('rejects bad counts and unknown modes', () => {
    for (const n of [0, 55, -1, 2.5, NaN]) expect(() => createSession(getMode, 'classic', n)).toThrow();
    expect(() => createSession(getMode, 'nope', 5)).toThrow(/Unknown mode/);
  });
  it('rejects decks with duplicate ids', () => {
    const bad: GameMode = { ...getMode('classic')!, id: 'bad', createDeck: () => [{ id: 'x', rank: 'A', suit: 'S' }, { id: 'x', rank: 'A', suit: 'S' }] };
    expect(() => createSession((i) => (i === 'bad' ? bad : undefined), 'bad', 1)).toThrow(/duplicate/);
  });
  it('navigates within bounds and finishes after the last card without revealing another', () => {
    let s = createSession(getMode, 'classic', 3);
    s = prevCard(s);
    expect(s.index).toBe(0);
    s = nextCard(nextCard(s));
    expect(s.index).toBe(2);
    expect(s.finished).toBe(false);
    s = nextCard(s);
    expect(s.finished).toBe(true);
    expect(s.index).toBe(2);
    expect(nextCard(s)).toBe(s);
    expect(prevCard(s).finished).toBe(false);
  });
  it('a new session resets the index', () => {
    expect(createSession(getMode, 'classic', 5).index).toBe(0);
  });
});

describe('mode isolation', () => {
  it('createDeck returns independent arrays each call', () => {
    const m = getMode('classic')!;
    const a = m.createDeck();
    const b = m.createDeck();
    a.pop();
    expect(b).toHaveLength(54);
    expect(a).not.toBe(b);
  });
});
