import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { I18nProvider } from '../i18n';

const setup = (locale: 'en' | 'zh-CN' | 'nb' = 'en') =>
  render(<I18nProvider initial={locale}><App /></I18nProvider>);

const status = () => screen.getAllByRole('status').map((e) => e.textContent).join(' ');

describe('App flow', () => {
  it('dial: keyboard and buttons reach 1..54', async () => {
    const user = userEvent.setup();
    setup();
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuenow', '5');
    slider.focus();
    await user.keyboard('{End}');
    expect(slider).toHaveAttribute('aria-valuenow', '54');
    expect(screen.getByRole('button', { name: 'More cards' })).toBeDisabled();
    await user.keyboard('{Home}');
    expect(slider).toHaveAttribute('aria-valuenow', '1');
    await user.click(screen.getByRole('button', { name: 'More cards' }));
    expect(slider).toHaveAttribute('aria-valuenow', '2');
    slider.focus();
    await user.keyboard('{PageUp}');
    expect(slider).toHaveAttribute('aria-valuenow', '12');
  });

  it('deals all N cards into the hand; tap pops a card out, tap again puts it back, tap another switches', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const hand = screen.getByRole('group', { name: 'Your cards' });
    const cards = within(hand).getAllByRole('button');
    expect(cards).toHaveLength(5);
    expect(screen.getByText('Tap a card to pick it out')).toBeInTheDocument();
    cards.forEach((c) => expect(c).toHaveAttribute('aria-pressed', 'false'));

    await user.click(cards[1]);
    expect(cards[1]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Tap a card to pick it out')).toBeNull();
    expect(status()).toContain('picked out');

    await user.click(cards[3]);
    expect(cards[1]).toHaveAttribute('aria-pressed', 'false');
    expect(cards[3]).toHaveAttribute('aria-pressed', 'true');
    expect(cards.filter((c) => c.getAttribute('aria-pressed') === 'true')).toHaveLength(1);

    await user.click(cards[3]);
    expect(cards[3]).toHaveAttribute('aria-pressed', 'false');
    expect(status()).toContain('back in your hand');
    expect(screen.getByText('Tap a card to pick it out')).toBeInTheDocument();
  });

  it('hand is keyboard operable (arrows move, Enter picks, Escape puts back)', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const cards = within(screen.getByRole('group', { name: 'Your cards' })).getAllByRole('button');
    cards[0].focus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(cards[1]).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    expect(cards[1]).toHaveAttribute('aria-pressed', 'false');
  });

  it('restart asks for confirmation, can be cancelled, and redeals', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const first = within(screen.getByRole('group', { name: 'Your cards' })).getAllByRole('button')[0];
    await user.click(first);
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(first).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    await user.click(screen.getByRole('dialog').querySelector('.primary') as HTMLElement);
    const again = within(screen.getByRole('group', { name: 'Your cards' })).getAllByRole('button');
    expect(again).toHaveLength(5);
    again.forEach((c) => expect(c).toHaveAttribute('aria-pressed', 'false'));
  });

  it('switching language mid-session keeps the focused card and updates names', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const cards = within(screen.getByRole('group', { name: 'Your cards' })).getAllByRole('button');
    await user.click(cards[2]);
    const before = cards[2].getAttribute('aria-label');
    await user.click(screen.getByRole('button', { name: '中文' }));
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByRole('group', { name: '你的手牌' })).toBeInTheDocument();
    expect(cards[2]).toHaveAttribute('aria-pressed', 'true');
    expect(cards[2].getAttribute('aria-label')).not.toBe(before);
  });
});
