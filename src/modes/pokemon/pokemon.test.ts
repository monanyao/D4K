import { describe, expect, it } from 'vitest';
import { createSession, maxPerPlayer } from '../../core/session';
import { getMode, listModes } from '../registry';
import { createPokemonDeck } from './deck';
import { typeMultiplier } from './types';
import { evaluatePokemon } from './rules';
import { cardScore, levelStats, statAtLevel } from './stats';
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
    expect(pokemonCardLabel(byName('Pikachu'), 'en')).toBe(`Pikachu · ${cardScore(byName('Pikachu'))}`);
  });

  it('Biggest card: the strongest card of each player, scaled by its type multiplier; equal results are a match', () => {
    const a = byName('Arceus'), p = byName('Pikachu'), g = byName('Gengar');
    const r = evaluatePokemon('card', [[p, g], [a]], 'en');
    expect(r.winning[0].length + r.winning[1].length).toBe(1);
    expect(r.details).toHaveLength(2);
    expect(evaluatePokemon('card', [[g], [g]], 'en').winners).toEqual([0, 1]);
  });

  it('type effectiveness decides between equal scores', () => {
    const fire = { ...byName('Charmander') }, grass = { ...byName('Bulbasaur') };
    expect(typeMultiplier(['Fire'], ['Grass'])).toBe(2);
    expect(typeMultiplier(['Grass'], ['Fire'])).toBe(0.5);
    expect(typeMultiplier(['Normal'], ['Ghost'])).toBe(0);
    expect(typeMultiplier(['Ground'], ['Flying'])).toBe(0);
    expect(typeMultiplier(['Fire', 'Flying'], ['Grass', 'Bug'])).toBe(4); // best attacking type, both defender types count
    const f = { ...fire, data: { ...fire.data!, types: ['Fire'], total: 300 } };
    const g = { ...grass, data: { ...f.data!, types: ['Grass'] } };
    const base = { ...f };
    expect(cardScore(f, 4)).toBe(cardScore(g, 4));
    expect(evaluatePokemon('card', [[f], [g]], 'en', 4).winners).toEqual([0]);
    expect(evaluatePokemon('hand', [[g], [f]], 'en', 4).winners).toEqual([1]);
    expect(base.id).toBe(f.id);
  });

  it('deals 100 distinct cards; every call returns a fresh array', () => {
    const s = createSession(getMode, 'pokemon', 4, 25);
    expect(new Set(s.hands.flat().map((c) => c.id)).size).toBe(100);
    expect(createPokemonDeck()).not.toBe(createPokemonDeck());
  });

  it('stats follow the official formula and grow with the round (level = round + 1)', () => {
    // Pikachu base HP 35 at level 50 with IV 31, EV 0: floor((70+31)*50/100) + 50 + 10 = 110
    expect(statAtLevel(35, 50, true)).toBe(110);
    // Pikachu base Speed 90 at level 50: floor((180+31)*50/100) + 5 = 110
    expect(statAtLevel(90, 50, false)).toBe(110);
    const p = byName('Pikachu');
    for (let level = 1; level < 30; level++) {
      const a = levelStats(p, level), b = levelStats(p, level + 1);
      b.forEach((v, i) => expect(v).toBeGreaterThan(a[i])); // every stat grows with each round
    }
    expect(cardScore(p, 4)).toBeGreaterThan(cardScore(p, 3));
    expect(cardScore(p, 0)).toBe(levelStats(p, 1).reduce((x, y) => x + y, 0));
  });

  it('a later round is scored with the grown stats', () => {
    const g = byName('Gengar'), a = byName('Arceus');
    const r0 = evaluatePokemon('hand', [[g], [a]], 'en', 0);
    const r9 = evaluatePokemon('hand', [[g], [a]], 'en', 9);
    expect(r9.details[0]).toContain(`${cardScore(g, 9)} →`);
    expect(cardScore(g, 9)).toBeGreaterThan(cardScore(g, 0));
    expect(r0.details[1]).toContain(`${cardScore(a, 0)} →`);
  });
});
