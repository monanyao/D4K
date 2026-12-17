import type { GameMode } from '../../core/types';
import { createClassicDeck } from './deck';
import { classicCardLabel } from './i18n';
import { CLASSIC_RULES, evaluateClassic } from './rules';
import { classicTheme } from './theme';

export const classicMode: GameMode = {
  id: 'classic',
  nameKey: 'mode.classic',
  theme: classicTheme,
  createDeck: createClassicDeck,
  cardLabel: classicCardLabel,
  minDraw: 1,
  maxDraw: 54,
  minPlayers: 1,
  maxPlayers: 4,
  rules: CLASSIC_RULES,
  defaultRule: 'card',
  evaluate: evaluateClassic,
};
