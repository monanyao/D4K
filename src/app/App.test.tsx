import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { I18nProvider } from '../i18n';

const setup = (locale: 'en' | 'zh-CN' | 'nb' = 'en') =>
  render(<I18nProvider initial={locale}><App /></I18nProvider>);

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

  it('draws cards one at a time until the deck is empty, then offers play again / home', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('5 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Draw a card' }));
    expect(screen.getByRole('img')).toBeInTheDocument();
    expect(screen.getByText('4 left')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous' })).toBeNull();
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'Draw again' }));
    expect(screen.getByText('Well done!')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Draw/ })).toBeNull();
    expect(screen.getByRole('img')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('slider')).toBeInTheDocument();
  });

  it('restart asks for confirmation and can be cancelled', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Draw a card' }));
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('4 left')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    await user.click(screen.getByRole('dialog').querySelector('.primary') as HTMLElement);
    expect(screen.getByText('5 left')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('switching language mid-session keeps the same card and updates lang', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Draw a card' }));
    const before = screen.getByRole('img').getAttribute('aria-label');
    await user.click(screen.getByRole('button', { name: '中文' }));
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByText('剩 4 张')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '再抽一张' })).toBeInTheDocument();
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toBe(before);
  });
});
