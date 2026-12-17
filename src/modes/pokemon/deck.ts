import type { Card } from '../../core/types';
import { POKEMON } from './data.generated';
import { POKEMON_IMAGES } from './images.generated';

/** Exactly 100 Pokémon cards. `rank` is the card's score (the base-stat total). A fresh array every call. */
export function createPokemonDeck(): Card[] {
  return POKEMON.map((p) => ({
    id: p.id,
    rank: String(p.total),
    suit: null,
    asset: POKEMON_IMAGES[p.slug],
    data: { dex: p.dex, types: p.types, stats: p.stats, total: p.total },
  }));
}
