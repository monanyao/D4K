export type Locale = 'en' | 'zh-CN' | 'nb';

/** Language-neutral card. No translated text is ever stored on a card. */
export type Card = {
  id: string;
  rank: string;
  suit: string | null;
  /** Mode-specific picture (e.g. an inlined image) — never translated text. */
  asset?: string;
  /** Mode-specific language-neutral facts (e.g. a Pokémon's types and stats). */
  data?: Readonly<Record<string, string | number | readonly string[] | readonly number[]>>;
};

/** Who won a round. `winners` has several players when it is a match. `details[p]` is a short localized summary of hand p. */
export type RoundResult = {
  winners: number[];
  details: string[];
  /** winning[p] = indexes in hand p of the cards that decide the round (empty for players who did not win). */
  winning: number[][];
};

/** `fixedCards`: the rule always deals exactly this many cards each (the player cannot change it). */
export type RuleDef = { id: string; nameKey: string; descKey: string; fixedCards?: number };

export type GameMode = {
  id: string;
  nameKey: string;
  theme: Record<string, string>;
  createDeck(): Card[];
  /** `round` is the 0-based round (a mode may scale its cards with it). */
  cardLabel(card: Card, locale: Locale, round?: number): string;
  /** Cards one player may take per draw. */
  minDraw: number;
  maxDraw: number;
  minPlayers: number;
  maxPlayers: number;
  /** Ways to decide a winner; the player picks one on the landing page. */
  rules: readonly RuleDef[];
  defaultRule: string;
  evaluate(ruleId: string, hands: Card[][], locale: Locale, round?: number): RoundResult;
};

export type Session = {
  modeId: string;
  players: number;
  /** Cards each player draws. */
  perPlayer: number;
  /** Size of the full deck the cards come from (e.g. 54). */
  deckSize: number;
  /** The whole deck in shuffled order; every round deals the next slice. */
  order: Card[];
  /** 0-based round. */
  round: number;
  /** hands[p] = the cards player p receives when they draw this round (disjoint slices of `order`). */
  hands: Card[][];
};
