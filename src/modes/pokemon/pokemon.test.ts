import { describe, expect, it } from 'vitest';
import { createSession, maxPerPlayer } from '../../core/session';
import { getMode, listModes } from '../registry';
import { createPokemonDeck } from './deck';
import { cardScore, evaluatePokemon } from './rules';
import { pokemonCardLabel, TYPE_COLORS } from './i18n';
import { POKEMON } from './data.generated';
import { POKEMON_IMAGES } from './images.generated';

const deck = createPokemonDeck();
const byName = (n: string) => deck.find((c) => c.id === POKEMON.find((p) => p.name.en === n)!.id)!;

describe('Pokémon mode', () => {
  it('registers next to Classic with exactly two rules (no Poker) and at least 2 players', () => {
    expect(listModes().map((m) => m.id)).toEqual(['classic', 'pokemon']);
    const m = getMode('pokemon')!;
    expect(m.rules.map((r) => r.id)).toEqual(['card', 'hand']);
    expect(m.minPlayers).toBe(2);
    expect(maxPerPlayer(m, 2, 100)).toBe(50);
    expect(maxPerPlayer(m, 4, 100)).toBe(25);
  });

  it('has 100 unique cards, each with a picture, types, six stats that add up, and every type has a colour code', () => {
    expect(deck).toHaveLength(100);
    expect(new Set(deck.map((c) => c.id)).size).toBe(100);
    expect(new Set(POKEMON.map((p) => p.dex)).size).toBe(100);
    for (const p of POKEMON) {
      expect(POKEMON_IMAGES[p.slug]).toMatch(/^data:image\/webp;base64,/);
      expect(p.stats).toHaveLength(6);
      expect(p.stats.reduce((a, b) => a + b, 0)).toBe(p.total);
      expect(p.types.length).toBeGreaterThanOrEqual(1);
      for (const t of p.types) expect(TYPE_COLORS[t]).toBeDefined();
      expect(p.name['zh-CN']).not.toBe(p.name.en);
    }
  });

  it('knows the most popular ones with their real base stats', () => {
    const pika = POKEMON.find((p) => p.name.en === 'Pikachu')!;
    expect(pika.stats).toEqual([35, 55, 40, 50, 50, 90]);
    expect(pika.types).toEqual(['Electric']);
    expect(POKEMON.find((p) => p.name.en === 'Charizard')!.types).toEqual(['Fire', 'Flying']);
    expect(pokemonCardLabel(byName('Pikachu'), 'en')).toBe('Pikachu · 320');
  });

  it('Biggest card: highest base-stat total wins, equal totals are a match; Biggest hand sums totals', () => {
    const a = byName('Arceus'), p = byName('Pikachu'), g = byName('Gengar');
    const r = evaluatePokemon('card', [[p, g], [a]], 'en');
    expect(r.winners).toEqual([1]);
    expect(r.winning).toEqual([[], [0]]);
    expect(r.details[0]).toBe('Gengar (500 pts)');
    expect(evaluatePokemon('card', [[g], [g]], 'en').winners).toEqual([0, 1]);
    const h = evaluatePokemon('hand', [[p, g], [a]], 'en');
    expect(cardScore(p) + cardScore(g)).toBe(820);
    expect(h.winners).toEqual([0]); // 820 > 720
    expect(h.winning).toEqual([[0, 1], []]);
    expect(h.details).toEqual(['820 pts', '720 pts']);
  });

  it('deals 100 distinct cards; every call returns a fresh array', () => {
    const s = createSession(getMode, 'pokemon', 4, 25);
    expect(new Set(s.hands.flat().map((c) => c.id)).size).toBe(100);
    expect(createPokemonDeck()).not.toBe(createPokemonDeck());
  });
});
