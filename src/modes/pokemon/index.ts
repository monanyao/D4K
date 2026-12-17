import type { GameMode } from '../../core/types';
import { createPokemonDeck } from './deck';
import { pokemonCardLabel } from './i18n';
import { evaluatePokemon, POKEMON_RULES } from './rules';
import { pokemonTheme } from './theme';

export const pokemonMode: GameMode = {
  id: 'pokemon',
  nameKey: 'mode.pokemon',
  theme: pokemonTheme,
  createDeck: createPokemonDeck,
  cardLabel: pokemonCardLabel,
  minDraw: 1,
  maxDraw: 100,
  minPlayers: 2,
  maxPlayers: 4,
  rules: POKEMON_RULES,
  defaultRule: 'card',
  evaluate: evaluatePokemon,
};
