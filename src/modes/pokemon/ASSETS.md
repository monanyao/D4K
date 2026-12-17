# Pokémon mode — data and picture provenance

- **Which Pokémon:** the 100 most popular (2026 ranking), https://www.universetcg.com/blogs/news/top-100-most-popular-pokemon (names only; `scripts/pokemon/top100.txt`).
- **Types and base stats:** https://pokemondb.net/pokedex/all (facts). Base stats are scaled by level with the official formula (`stats.ts`); score = total of the level stats. Form-only species (Giratina, Shaymin, Zygarde, Lycanroc, Meloetta) use their first listed form.
- **Pictures:** HOME sprites from https://img.pokemondb.net (see https://pokemondb.net/pokedex/national), cropped to the visible part and shrunk to 144 px WebP, inlined in `images.generated.ts`. **Copied at the project owner's request. The artwork belongs to its rights holders (Nintendo / Game Freak / The Pokémon Company); this is an unofficial fan project and the pictures must not be republished publicly without the owner's explicit decision.**
- **Chinese names:** https://pokeapi.co (`zh-hans`). Norwegian uses the English names. Stat/type labels are translated by hand and need a native-speaker check.
- **Type colour codes:** the pokemondb.net colours, as used by the 2T1L4K game.
- No Poké Ball, logos, sounds or creature drawings of our own are used; the theme is abstract (sunburst, bolts, stars, bubbles).
- Regenerate with `python scripts/pokemon/generate.py <cache-dir>` (needs Pillow and network); the generated files are committed.
