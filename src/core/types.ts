export type Locale = 'en' | 'zh-CN' | 'nb';

/** Language-neutral card. No translated text is ever stored on a card. */
export type Card = { id: string; rank: string; suit: string | null; asset?: string };

export type GameMode = {
  id: string;
  nameKey: string;
  theme: Record<string, string>;
  createDeck(): Card[];
  cardLabel(card: Card, locale: Locale): string;
  minDraw: number;
  maxDraw: number;
};

export type Session = {
  modeId: string;
  count: number;
  cards: Card[];
  /** How many cards have been drawn so far (0..count). The current card is cards[drawn - 1]. */
  drawn: number;
};
