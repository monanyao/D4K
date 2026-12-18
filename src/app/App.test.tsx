import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { I18nProvider } from '../i18n';

const setup = (locale: 'en' | 'zh-CN' | 'nb' = 'en') =>
  render(<I18nProvider initial={locale}><App /></I18nProvider>);

/** The winners' cards pop out by themselves; put them all back so a test starts from a calm table. */
const putAllBack = async (user: ReturnType<typeof userEvent.setup>) => {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('.hcard[aria-pressed="true"]'))) {
    await user.click(el);
    const big = screen.queryByRole('dialog'); // Pokémon: a popped card first enlarges; touching it puts it back
    if (big) await user.click(within(big).getByRole('button'));
  }
};

const status = () => screen.getAllByRole('status').map((e) => e.textContent).join(' ');

describe('App flow', () => {
  it('has no always-visible language bar; settings gear opens a panel, Escape closes it', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.queryByRole('button', { name: '中文' })).toBeNull();
    const gear = screen.getByRole('button', { name: 'Settings' });
    expect(gear).toHaveAttribute('aria-expanded', 'false');
    await user.click(gear);
    expect(gear).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Norsk' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: 'Norsk' })).toBeNull();
  });

  it('typewriter keys: − is above the reel and + below it, attached to it', () => {
    setup();
    const group = screen.getByRole('group', { name: 'Players' });
    const kids = Array.from(group.children).map((e) => e.getAttribute('aria-label') ?? e.className);
    expect(kids[0]).toBe('Fewer players');
    expect(kids[kids.length - 1]).toBe('More players');
  });

  it('reels: players 1–4, cards each shrinks with more players, keyboard and buttons work', async () => {
    const user = userEvent.setup();
    setup();
    const players = screen.getByRole('slider', { name: 'Players' });
    const cards = screen.getByRole('slider', { name: 'Cards each' });
    expect(players).toHaveAttribute('aria-valuenow', '2');
    expect(cards).toHaveAttribute('aria-valuenow', '5');
    expect(cards).toHaveAttribute('aria-valuemax', '27');
    cards.focus();
    await user.keyboard('{End}');
    expect(cards).toHaveAttribute('aria-valuenow', '27');
    players.focus();
    await user.keyboard('{End}');
    expect(players).toHaveAttribute('aria-valuenow', '4');
    expect(cards).toHaveAttribute('aria-valuemax', '13');
    expect(cards).toHaveAttribute('aria-valuenow', '13'); // clamped
    expect(screen.getByRole('button', { name: 'More players' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Fewer players' }));
    expect(players).toHaveAttribute('aria-valuenow', '3');
    players.focus();
    await user.keyboard('{Home}');
    expect(players).toHaveAttribute('aria-valuenow', '2'); // every rule needs at least 2 players
    expect(cards).toHaveAttribute('aria-valuemax', '27');
    expect(screen.getByRole('button', { name: 'Fewer players' })).toBeDisabled();
  });

  it('starts with the full deck and player icons; nothing is drawn automatically', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText('54 left')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Player \d:/ })).toHaveLength(2);
    expect(screen.queryByRole('group', { name: 'Your cards' })).toBeNull();
    expect(screen.getByText('Tap a player to draw cards')).toBeInTheDocument();
  });

  it('players draw by tapping their icon; deck count drops; every hand appears next to its icon once all have drawn', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    expect(screen.getByText('49 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Player 1: 5 cards/ })).toBeInTheDocument();
    // not everyone has drawn yet: no hands are shown
    await user.click(screen.getByRole('button', { name: /^Player 1: 5 cards/ }));
    expect(screen.queryByRole('group', { name: /Cards$/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    expect(screen.getByText('44 left')).toBeInTheDocument();

    // everyone has drawn: both hands are shown at once, each in its own player's seat
    const h1 = screen.getByRole('group', { name: 'Player 1 – Cards' });
    const h2 = screen.getByRole('group', { name: 'Player 2 – Cards' });
    const names1 = within(h1).getAllByRole('button').map((c) => c.getAttribute('aria-label'));
    const names2 = within(h2).getAllByRole('button').map((c) => c.getAttribute('aria-label'));
    expect(names1).toHaveLength(5);
    expect(names2).toHaveLength(5);
    expect(names2.some((n) => names1.includes(n))).toBe(false); // different players never share a card
    // each hand sits in the same seat as its player icon
    expect(h1.closest('.seat')).toContainElement(screen.getByRole('button', { name: /^Player 1: 5 cards/ }));
    expect(h2.closest('.seat')).toContainElement(screen.getByRole('button', { name: /^Player 2: 5 cards/ }));
    expect(screen.getByText('Tap a card to pick it out')).toBeInTheDocument();
  });

  it('players sit on the two sides: odd players left, even players right', async () => {
    const user = userEvent.setup();
    setup();
    screen.getByRole('slider', { name: 'Players' }).focus();
    await user.keyboard('{End}');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const left = document.querySelector('.side.left')!;
    const right = document.querySelector('.side.right')!;
    expect(within(left as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Player 1: Draw', 'Player 3: Draw']);
    expect(within(right as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Player 2: Draw', 'Player 4: Draw']);
  });

  it('a card pops out of its own hand; other hands are independent', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    const c1 = within(screen.getByRole('group', { name: 'Player 1 – Cards' })).getAllByRole('button');
    const c2 = within(screen.getByRole('group', { name: 'Player 2 – Cards' })).getAllByRole('button');
    await putAllBack(user);
    await user.click(c1[1]);
    expect(c1[1]).toHaveAttribute('aria-pressed', 'true');
    await user.click(c2[2]);
    expect(c2[2]).toHaveAttribute('aria-pressed', 'true');
    expect(c1[1]).toHaveAttribute('aria-pressed', 'true'); // player 1's pick is unaffected
    await user.click(c1[3]); // switch inside hand 1
    expect(c1[1]).toHaveAttribute('aria-pressed', 'false');
    expect(c1[3]).toHaveAttribute('aria-pressed', 'true');
    await user.click(c1[3]); // put back
    expect(c1[3]).toHaveAttribute('aria-pressed', 'false');
    expect(status()).toContain('back in your hand');
  });

  it('two players with 27 cards each: deck empties and both 27-card hands appear next to their icons', async () => {
    const user = userEvent.setup();
    setup();
    screen.getByRole('slider', { name: 'Cards each' }).focus();
    await user.keyboard('{End}');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    expect(screen.getByText('Deck is empty')).toBeInTheDocument();
    const cards = [1, 2].flatMap((n) => within(screen.getByRole('group', { name: `Player ${n} – Cards` })).getAllByRole('button'));
    expect(cards).toHaveLength(54);
    expect(new Set(cards.map((c) => c.getAttribute('aria-label'))).size).toBe(54);
  });

  it('hand is keyboard operable (arrows move, Enter picks, Escape puts back)', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    const cards = within(screen.getByRole('group', { name: 'Player 1 – Cards' })).getAllByRole('button');
    await putAllBack(user);
    cards[0].focus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(cards[1]).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    expect(cards[1]).toHaveAttribute('aria-pressed', 'false');
  });

  it('restart asks for confirmation, can be cancelled, and resets to a full deck', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    expect(screen.getByText('49 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('49 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    await user.click(screen.getByRole('dialog').querySelector('.primary') as HTMLElement);
    expect(screen.getByText('54 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Player 1: Draw' })).toBeInTheDocument();
  });

  it('switching language mid-game keeps drawn state and updates names', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: '中文' }));
    expect(screen.queryByRole('group', { name: 'Settings' })).toBeNull(); // panel closes after picking
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByRole('button', { name: '玩家 1: 5 张牌' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '玩家 2: 抽牌' })).toBeInTheDocument();
    expect(screen.getByText('剩 49 张')).toBeInTheDocument();
  });

  it('rule switch picks a rule; a verdict appears once all drew; next round draws from the rest of the deck', async () => {
    const user = userEvent.setup();
    setup();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual(['Poker', 'Biggest card', 'Biggest hand']);
    expect(screen.getByRole('radio', { name: 'Biggest card' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Biggest hand' }));
    expect(screen.getByRole('radio', { name: 'Biggest hand' })).toBeChecked();
    expect(screen.getByText('The highest total score wins')).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Biggest card' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Biggest hand' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(document.querySelector('.verdict')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    expect(document.querySelector('.verdict')?.textContent).toMatch(/wins!|It's a match/);
    expect(screen.getByText(/pts · 2: .* pts/)).toBeInTheDocument();
    expect(screen.getByText('44 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByText('44 left')).toBeInTheDocument();
    expect(document.querySelector('.verdict')).toBeNull();
    expect(screen.queryAllByRole('button', { name: /Card|of/ }).filter((b) => b.classList.contains('hcard'))).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    expect(screen.getByText('39 left')).toBeInTheDocument();
  });

  it('Auto-draw switch: cards are dealt without tapping the player icons, also in the next round', async () => {
    const user = userEvent.setup();
    setup();
    const sw = screen.getByRole('switch', { name: /Auto-draw/ });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(document.querySelector('.verdict')).not.toBeNull());
    expect(screen.getByText('44 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next round' }));
    await waitFor(() => expect(screen.getByText('34 left')).toBeInTheDocument());
    await waitFor(() => expect(document.querySelector('.verdict')).not.toBeNull());
  });

  it('Poker fixes the cards at 5 and locks the reel; other rules give the choice back', async () => {
    const user = userEvent.setup();
    setup();
    const cards = screen.getByRole('slider', { name: 'Cards each' });
    await user.click(screen.getByRole('radio', { name: 'Poker' }));
    expect(cards).toHaveAttribute('aria-valuenow', '5');
    expect(cards).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'More cards' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fewer cards' })).toBeDisabled();
    cards.focus();
    await user.keyboard('{End}');
    expect(cards).toHaveAttribute('aria-valuenow', '5');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    expect(screen.getByText('49 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Home' }));
    await user.click(screen.getByRole('radio', { name: 'Biggest card' }));
    expect(screen.getByRole('slider', { name: 'Cards each' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: 'More cards' })).toBeEnabled();
  });

  it('rounds stop when the deck is too small for another', async () => {
    const user = userEvent.setup();
    setup();
    screen.getByRole('slider', { name: 'Players' }).focus();
    await user.keyboard('{End}');
    screen.getByRole('slider', { name: 'Cards each' }).focus();
    await user.keyboard('{End}');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    for (let p = 1; p <= 4; p++) await user.click(screen.getByRole('button', { name: new RegExp(`^Player ${p}: Draw`) }));
    expect(screen.queryByRole('button', { name: 'Next round' })).toBeNull();
    expect(screen.getByText('Not enough cards for another round')).toBeInTheDocument();
  });

  it('after the last draw the winning cards pop out by themselves; Biggest hand pops the whole winning hand', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    const pressed = () => document.querySelectorAll('.hcard[aria-pressed="true"]').length;
    expect(pressed()).toBeGreaterThanOrEqual(1); // Biggest card: the top card of each winner
    expect(pressed()).toBeLessThanOrEqual(2);
    await user.click(screen.getByRole('button', { name: 'Home' }));
    await user.click(screen.getByRole('radio', { name: 'Biggest hand' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: /^Player 1: Draw/ }));
    await user.click(screen.getByRole('button', { name: /^Player 2: Draw/ }));
    const n = pressed();
    expect(n === 5 || n === 10).toBe(true); // one winning hand, or both on a tie
    const first = document.querySelector('.hcard[aria-pressed="true"]') as HTMLElement;
    await user.click(first); // tapping a popped card puts it back
    expect(pressed()).toBe(n - 1);
  });

  it('Pokémon mode: chip next to Classic, only two rules, 100-card deck, level shows the round number', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Pokémon' }));
    expect(document.documentElement.dataset.mode).toBe('pokemon');
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['Biggest card', 'Biggest hand']);
    expect(screen.getByText('The strongest Pokémon card wins')).toBeInTheDocument();
    const cards = screen.getByRole('slider', { name: 'Cards each' });
    expect(cards).toHaveAttribute('aria-valuemax', '50');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText('100 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    expect(screen.getByText('95 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    expect(document.querySelectorAll('.hcard')).toHaveLength(10);
    expect(document.querySelector('.verdict')?.textContent).toMatch(/wins!|It's a match/);
    const level = () => Array.from(document.querySelectorAll('.pk-level text')).map((t) => t.textContent);
    expect(level().filter((t) => t === '1').length).toBeGreaterThanOrEqual(10);
    expect(document.querySelectorAll('.pk-grow')).toHaveLength(0); // level 1: nothing to compare with
    await user.click(screen.getByRole('button', { name: 'Next round' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    expect(level().filter((t) => t === '2').length).toBeGreaterThanOrEqual(10);
    expect(document.querySelectorAll('.pk-grow').length).toBeGreaterThan(10); // stats grew since level 1: highlighted on the cards
    await user.click(screen.getByRole('button', { name: 'Home' }));
    await user.click(screen.getByRole('button', { name: 'Classic' }));
    expect(document.documentElement.dataset.mode).toBe('classic');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('Pokémon mode: popped card enlarges when touched again; touching the big card puts it back in the hand', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.queryByRole('button', { name: 'All cards' })).toBeNull(); // Classic has no card browser
    await user.click(screen.getByRole('button', { name: 'Pokémon' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Player 1: Draw' }));
    await user.click(screen.getByRole('button', { name: 'Player 2: Draw' }));
    await putAllBack(user);
    const card = document.querySelectorAll<HTMLElement>('.hcard')[2];
    await user.click(card); // pops out
    expect(card).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(card); // popped: enlarge
    const big = screen.getByRole('dialog');
    expect(big.querySelector('svg')).not.toBeNull();
    expect(card).toHaveAttribute('aria-pressed', 'true'); // still popped underneath
    await user.click(within(big).getByRole('button'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveAttribute('aria-pressed', 'false'); // back in the hand, not popped
  });

  it('Pokémon mode: the all-cards browser shows 100 cards you can swipe/step through', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Pokémon' }));
    await user.click(screen.getByRole('button', { name: 'All cards' }));
    const dlg = screen.getByRole('dialog', { name: 'All Pokémon cards' });
    expect(dlg.querySelectorAll('.card-slide')).toHaveLength(100);
    expect(within(dlg).getByText('1 / 100')).toBeInTheDocument();
    expect(dlg.querySelectorAll('.card-slide svg').length).toBeLessThanOrEqual(5); // only nearby cards are drawn
    await user.click(within(dlg).getByRole('button', { name: 'Next card' }));
    expect(within(dlg).getByText('2 / 100')).toBeInTheDocument();
    await user.keyboard('{End}');
    expect(within(dlg).getByText('100 / 100')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
