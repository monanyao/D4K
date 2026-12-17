import type { Card, Locale } from '../../core/types';
import { POKEMON } from './data.generated';
import { cardScore } from './stats';

const byId = new Map(POKEMON.map((p) => [p.id, p]));

export const pokemonName = (card: Card, locale: Locale): string => byId.get(card.id)?.name[locale] ?? card.id;

/** "Pikachu, total 320" style label used for screen readers and captions. */
export function pokemonCardLabel(card: Card, locale: Locale, round = 0): string {
  const total = cardScore(card, round);
  return `${pokemonName(card, locale)} · ${new Intl.NumberFormat(locale).format(total)}`;
}

const TYPES: Record<Locale, Record<string, string>> = {
  en: { Normal: 'Normal', Fire: 'Fire', Water: 'Water', Electric: 'Electric', Grass: 'Grass', Ice: 'Ice', Fighting: 'Fighting', Poison: 'Poison', Ground: 'Ground', Flying: 'Flying', Psychic: 'Psychic', Bug: 'Bug', Rock: 'Rock', Ghost: 'Ghost', Dragon: 'Dragon', Dark: 'Dark', Steel: 'Steel', Fairy: 'Fairy' },
  'zh-CN': { Normal: '一般', Fire: '火', Water: '水', Electric: '电', Grass: '草', Ice: '冰', Fighting: '格斗', Poison: '毒', Ground: '地面', Flying: '飞行', Psychic: '超能力', Bug: '虫', Rock: '岩石', Ghost: '幽灵', Dragon: '龙', Dark: '恶', Steel: '钢', Fairy: '妖精' },
  nb: { Normal: 'Normal', Fire: 'Ild', Water: 'Vann', Electric: 'Elektrisk', Grass: 'Gress', Ice: 'Is', Fighting: 'Kamp', Poison: 'Gift', Ground: 'Bakke', Flying: 'Flyvende', Psychic: 'Psykisk', Bug: 'Insekt', Rock: 'Stein', Ghost: 'Spøkelse', Dragon: 'Drage', Dark: 'Mørk', Steel: 'Stål', Fairy: 'Fe' },
};
export const typeName = (type: string, locale: Locale): string => TYPES[locale][type] ?? type;

/** Short stat labels in pokemondb order: HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. */
const STATS: Record<Locale, string[]> = {
  en: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
  'zh-CN': ['体力', '攻击', '防御', '特攻', '特防', '速度'],
  nb: ['HP', 'Ang', 'For', 'SAng', 'SFor', 'Fart'],
};
export const statLabels = (locale: Locale): string[] => STATS[locale];

export const totalLabel = (locale: Locale): string => ({ en: 'Total', 'zh-CN': '总和', nb: 'Sum' })[locale];

/** Type colour codes (pokemondb.net / the 2T1L4K game) with a readable text colour. */
export const TYPE_COLORS: Record<string, { bg: string; fg: string }> = {
  Normal: { bg: '#aaaa99', fg: '#14142b' }, Fire: { bg: '#ff4422', fg: '#14142b' }, Water: { bg: '#3399ff', fg: '#14142b' },
  Electric: { bg: '#ffcc33', fg: '#14142b' }, Grass: { bg: '#77cc55', fg: '#14142b' }, Ice: { bg: '#66ccff', fg: '#14142b' },
  Fighting: { bg: '#bb5544', fg: '#ffffff' }, Poison: { bg: '#aa5599', fg: '#ffffff' }, Ground: { bg: '#ddbb55', fg: '#14142b' },
  Flying: { bg: '#8899ff', fg: '#14142b' }, Psychic: { bg: '#ff5599', fg: '#14142b' }, Bug: { bg: '#aabb22', fg: '#14142b' },
  Rock: { bg: '#bbaa66', fg: '#14142b' }, Ghost: { bg: '#6666bb', fg: '#ffffff' }, Dragon: { bg: '#7766ee', fg: '#000000' },
  Dark: { bg: '#775544', fg: '#ffffff' }, Steel: { bg: '#aaaabb', fg: '#14142b' }, Fairy: { bg: '#ee99ee', fg: '#14142b' },
};

const pts: Record<Locale, (n: string) => string> = { en: (n) => `${n} pts`, 'zh-CN': (n) => `${n}分`, nb: (n) => `${n} poeng` };
export const pointsText = (n: number, locale: Locale): string => pts[locale](new Intl.NumberFormat(locale).format(n));
