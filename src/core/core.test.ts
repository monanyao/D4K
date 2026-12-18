import { describe, expect, it } from 'vitest';
import { secureRandomInt, shuffle } from './shuffle';
import { cardsLeftAtRoundStart, createSession, maxPerPlayer, nextRound, toggleFocus } from './session';
import { computeLayout } from './handLayout';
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
  const ids = (cards: { id: string }[]) => cards.map((c) => c.id);

  it('two players: draw N distinct cards each for every N in 1..27', () => {
    for (let n = 1; n <= 27; n++) {
      const s = createSession(getMode, 'classic', 2, n);
      expect(s.hands).toHaveLength(2);
      expect(s.hands[0]).toHaveLength(n);
      expect(new Set(ids(s.hands[0])).size).toBe(n);
      expect(s.deckSize).toBe(54);
    }
  });
  it('multiplayer: every card across all hands is distinct and from one deck', () => {
    for (const players of [2, 3, 4]) {
      const per = maxPerPlayer(getMode('classic')!, players, 54);
      const s = createSession(getMode, 'classic', players, per);
      const all = s.hands.flat();
      expect(all).toHaveLength(players * per);
      expect(new Set(ids(all)).size).toBe(players * per);
      expect(players * per).toBeLessThanOrEqual(54);
    }
  });
  it('maxPerPlayer shrinks as players increase', () => {
    const m = getMode('classic')!;
    expect([2, 3, 4].map((p) => maxPerPlayer(m, p, 54))).toEqual([27, 18, 13]);
  });
  it('rejects bad counts, bad player numbers, over-dealing and unknown modes', () => {
    for (const n of [0, 28, -1, 2.5, NaN]) expect(() => createSession(getMode, 'classic', 2, n)).toThrow();
    for (const p of [0, 1, 5, 1.5]) expect(() => createSession(getMode, 'classic', p, 3)).toThrow();
    expect(() => createSession(getMode, 'classic', 4, 14)).toThrow();
    expect(() => createSession(getMode, 'nope', 2, 5)).toThrow(/Unknown mode/);
  });
  it('rejects decks with duplicate ids', () => {
    const bad: GameMode = { ...getMode('classic')!, id: 'bad', createDeck: () => [{ id: 'x', rank: 'A', suit: 'S' }, { id: 'x', rank: 'A', suit: 'S' }] };
    expect(() => createSession((i) => (i === 'bad' ? bad : undefined), 'bad', 2, 1)).toThrow(/duplicate/);
  });
  it('toggleFocus: tap focuses, tap again puts back, tap another switches', () => {
    expect(toggleFocus([], 2)).toEqual([2]);
    expect(toggleFocus([2], 2)).toEqual([]);
    expect(toggleFocus([2], 4)).toEqual([4]);
    expect(toggleFocus([1, 2, 3], 5)).toEqual([1, 2, 3, 5]); // a popped winning hand keeps its cards
    expect(toggleFocus([1, 2, 3], 2)).toEqual([1, 3]);
  });
  it('every session deals a fresh shuffle', () => {
    const a = ids(createSession(getMode, 'classic', 2, 27).hands[0]).join();
    const b = ids(createSession(getMode, 'classic', 2, 27).hands[0]).join();
    expect(a).not.toBe(b);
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

describe('hand layout', () => {
  const sizes: Array<[number, number]> = [[100, 180], [110, 380], [150, 200], [180, 300], [300, 400], [600, 300]];
  it('keeps every card (inner half shown) and every picked card inside the hand rectangle', () => {
    for (const side of ['left', 'right'] as const) {
      for (const [W, H] of sizes) {
        for (let n = 1; n <= 54; n++) {
          const L = computeLayout(W, H, n, side);
          expect(L.places).toHaveLength(n);
          L.places.forEach((p, i) => {
            expect(p.cy - L.cardW / 2).toBeGreaterThanOrEqual(-1);
            expect(p.cy + L.cardW / 2).toBeLessThanOrEqual(H + 1);
            const tip = side === 'left' ? p.cx + L.cardH / 2 : p.cx - L.cardH / 2; // inner end of the card
            expect(tip).toBeGreaterThanOrEqual(-1);
            expect(tip).toBeLessThanOrEqual(W + 1);
            const q = L.pop(i);
            expect(q.cx - (L.cardH * q.scale) / 2).toBeGreaterThanOrEqual(-1);
            expect(q.cx + (L.cardH * q.scale) / 2).toBeLessThanOrEqual(W + 1);
            expect(q.cy - (L.cardW * q.scale) / 2).toBeGreaterThanOrEqual(-1);
            expect(q.cy + (L.cardW * q.scale) / 2).toBeLessThanOrEqual(H + 1);
          });
        }
      }
    }
  });
});

describe('rounds', () => {
  it('next round deals the following disjoint slices of the same deck until too few cards remain', () => {
    let s = createSession(getMode, 'classic', 4, 13);
    const seen = new Set(s.hands.flat().map((c) => c.id));
    expect(seen.size).toBe(52);
    expect(nextRound(s)).toBeNull(); // only 2 cards left
    s = createSession(getMode, 'classic', 2, 5);
    const first = new Set(s.hands.flat().map((c) => c.id));
    const n = nextRound(s)!;
    expect(n.round).toBe(1);
    expect(n.hands.flat().every((c) => !first.has(c.id))).toBe(true);
    expect(new Set([...first, ...n.hands.flat().map((c) => c.id)]).size).toBe(20);
    expect(cardsLeftAtRoundStart(n)).toBe(44);
  });

  it('next round reshuffles what is left of the deck (finished rounds stay put)', () => {
    const s = createSession(getMode, 'classic', 2, 5);
    const n = nextRound(s, () => 0)!; // deterministic "random": a rotation of the rest
    expect(n.order.slice(0, 10)).toEqual(s.order.slice(0, 10));
    const ids = (o: typeof s.order) => o.map((c) => c.id).sort();
    expect(ids(n.order)).toEqual(ids(s.order));
    const m = nextRound(s)!;
    expect(m.order.slice(10)).not.toEqual(s.order.slice(10));
  });
});
