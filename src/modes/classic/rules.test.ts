import { describe, expect, it } from 'vitest';
import type { Card } from '../../core/types';
import { createClassicDeck } from './deck';
import { cardValue, evaluateClassic, pokerScore } from './rules';

const deck = createClassicDeck();
const c = (id: string): Card => deck.find((x) => x.id === id)!;
const hand = (...ids: string[]) => ids.map(c);

describe('classic rules', () => {
  it('card values: 2..10, J11 Q12 K13 A14, plain joker 15, coloured joker 16', () => {
    expect(['2', '10', 'J', 'Q', 'K', 'A'].map((r) => cardValue(c(`${r}S`)))).toEqual([2, 10, 11, 12, 13, 14]);
    expect(cardValue(c('JOKER-2'))).toBe(15);
    expect(cardValue(c('JOKER-1'))).toBe(16);
  });

  it('Biggest card: Joker (colour) > Joker > A > K ...; same top card is a match', () => {
    const r = (a: string[], b: string[]) => evaluateClassic('card', [hand(...a), hand(...b)], 'en');
    expect(r(['JOKER-1', '2C'], ['JOKER-2', 'AS']).winners).toEqual([0]);
    expect(r(['JOKER-2'], ['AS', 'KD']).winners).toEqual([0]);
    expect(r(['KS', 'QD'], ['AS']).winners).toEqual([1]);
    expect(r(['AC', '3D'], ['AH', '9H']).winners).toEqual([0, 1]); // both hold an Ace → match
    expect(r(['AC'], ['3D']).details).toEqual(['Ace of clubs', '3 of diamonds']);
  });

  it('Biggest hand: totals with J11 Q12 K13 A14 jokers 15/16', () => {
    const r = evaluateClassic('hand', [hand('JS', 'QS', 'KS'), hand('AS', '10D', 'JOKER-1'), hand('5C', '5D')], 'en');
    expect(r.details).toEqual(['36 pts', '40 pts', '10 pts']);
    expect(r.winners).toEqual([1]);
    expect(evaluateClassic('hand', [hand('AS', '2S'), hand('KS', '3S')], 'en').winners).toEqual([0, 1]); // 16 = 16
  });

  it('Poker: categories and ordering', () => {
    const cat = (...ids: string[]) => pokerScore(hand(...ids))[0];
    expect(cat('AS', 'KS', 'QS', 'JS', '10S')).toBe(8);
    expect(cat('9S', '9H', '9D', '9C', '2D')).toBe(7);
    expect(cat('9S', '9H', '9D', '2C', '2D')).toBe(6);
    expect(cat('2S', '5S', '9S', 'JS', 'KS')).toBe(5);
    expect(cat('5S', '6H', '7D', '8C', '9D')).toBe(4);
    expect(cat('AS', '2H', '3D', '4C', '5D')).toBe(4); // wheel
    expect(cat('9S', '9H', '9D', '2C', '4D')).toBe(3);
    expect(cat('9S', '9H', '4D', '4C', '2D')).toBe(2);
    expect(cat('9S', '9H', '4D', '6C', '2D')).toBe(1);
    expect(cat('9S', 'KH', '4D', '6C', '2D')).toBe(0);
    expect(cat('JOKER-1', '9S')).toBe(0); // jokers are not used in poker
  });

  it('Poker: best five of a bigger hand, kickers, and ties', () => {
    expect(pokerScore(hand('2S', '2H', '9D', 'KC', '3D', '3S', 'JD'))[0]).toBe(2); // two pair out of seven
    const r = (a: string[], b: string[]) => evaluateClassic('poker', [hand(...a), hand(...b)], 'en');
    expect(r(['9S', '9H', 'AD', '4C', '2D'], ['9D', '9C', 'KD', '4S', '2H']).winners).toEqual([0]); // kicker
    expect(r(['9S', '9H', 'AD', '4C', '2D'], ['9D', '9C', 'AH', '4S', '2C']).winners).toEqual([0, 1]); // match
    expect(r(['5S', '6H', '7D', '8C', '9D'], ['AS', 'AH', 'AD', '4C', '2D']).details).toEqual(['Straight', 'Three of a kind']);
  });

  it('reports the winning cards: best card, poker cards, or the whole hand', () => {
    const card = evaluateClassic('card', [hand('2C', 'AS', '5D'), hand('KS')], 'en');
    expect(card.winning).toEqual([[1], []]);
    const hands = [hand('9S', 'KH', '9H', '2C', '4D'), hand('3S', '5H', '7D', '8C', 'JD')];
    const poker = evaluateClassic('poker', hands, 'en');
    expect(poker.winners).toEqual([0]);
    expect([...poker.winning[0]].sort()).toEqual([0, 1, 2, 3, 4].sort()); // pair of 9s + three kickers
    expect(poker.winning[1]).toEqual([]);
    expect(evaluateClassic('poker', [hand('2S', '2H', '9D', 'KC', '3D', '3S', 'JD'), hand('4S')], 'en').winning[0]).toHaveLength(5);
    const total = evaluateClassic('hand', [hand('AS', 'KS'), hand('2S', '3S')], 'en');
    expect(total.winning).toEqual([[0, 1], []]);
    const tie = evaluateClassic('card', [hand('AS', '2S'), hand('AD')], 'en');
    expect(tie.winning).toEqual([[0], [0]]);
  });
});
