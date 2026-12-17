import { createContext, useContext } from 'react';

/** Which mode's card art to draw, and the level shown on Pokémon cards (the round number). */
export type CardStyle = { modeId: string; level: number };
export const CardStyleContext = createContext<CardStyle>({ modeId: 'classic', level: 1 });
export const useCardStyle = (): CardStyle => useContext(CardStyleContext);
