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

  it('plays through all cards to the end screen and back home', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Well done!')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('slider')).toBeInTheDocument();
  });

  it('restart asks for confirmation and can be cancelled', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    await user.click(screen.getByRole('dialog').querySelector('.primary') as HTMLElement);
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
  });

  it('switching language mid-session keeps the same card and updates lang', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    const before = screen.getByRole('img').getAttribute('aria-label');
    await user.click(screen.getByRole('button', { name: '中文' }));
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一张' })).toBeInTheDocument();
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toBe(before);
  });
});
