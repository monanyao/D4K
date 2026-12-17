export type Locale = 'en' | 'zh-CN' | 'nb';

/** Language-neutral card. No translated text is ever stored on a card. */
export type Card = { id: string; rank: string; suit: string | null; asset?: string };

export type GameMode = {
  id: string;
  nameKey: string;
  theme: Record<string, string>;
  createDeck(): Card[];
  cardLabel(card: Card, locale: Locale): string;
  /** Cards one player may take per draw. */
  minDraw: number;
  maxDraw: number;
  minPlayers: number;
  maxPlayers: number;
};

export type Session = {
  modeId: string;
  players: number;
  /** Cards each player draws. */
  perPlayer: number;
  /** Size of the full deck the cards come from (e.g. 54). */
  deckSize: number;
  /** hands[p] = the cards player p receives when they draw (already shuffled/dealt from one deck). */
  hands: Card[][];
};
