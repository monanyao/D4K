import { useEffect, useRef, useState } from 'react';
import type { Card } from '../core/types';
import { useI18n } from '../i18n';
import { CardFace } from './CardFace';

/** Swipe through every card of the mode (like the card browser in 2T1L4K). Only the cards near the current one are drawn. */
export function CardBrowser({ cards, labelOf, onClose }: { cards: Card[]; labelOf: (c: Card) => string; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    root.current?.querySelector<HTMLElement>('.cards-close')?.focus();
    return () => previous?.focus?.();
  }, []);

  const goTo = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const n = Math.min(cards.length - 1, Math.max(0, i));
    if (typeof el.scrollTo === 'function') el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    else el.scrollLeft = n * el.clientWidth;
    setIndex(n);
  };
  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const onKeyDown = (e: globalThis.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowRight') goTo(index + 1);
    else if (e.key === 'ArrowLeft') goTo(index - 1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(cards.length - 1);
    else if (e.key === 'Tab') {
      const items = Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled)'));
      const first = items[0];
      const last = items[items.length - 1];
      const inside = root.current!.contains(document.activeElement);
      if (!inside || (e.shiftKey && document.activeElement === first)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    } else return;
    e.preventDefault();
  };

  // listen on the document: a button that becomes disabled (first/last card) drops focus to the page
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="overlay browser" ref={root} role="dialog" aria-modal="true" aria-label={t('cards.title')}>
      <div className="browser-box">
        <div className="browser-head">
          <strong>{t('cards.title')}</strong>
          <button type="button" className="btn cards-close" onClick={onClose}>{t('cards.back')}</button>
        </div>
        <div className="card-track" ref={track} onScroll={onScroll} role="group" aria-roledescription="carousel" aria-label={t('cards.title')}>
          {cards.map((c, i) => (
            <div key={c.id} className="card-slide" role="group" aria-roledescription="slide" aria-label={`${fmt(i + 1)} / ${fmt(cards.length)}: ${labelOf(c)}`}>
              {Math.abs(i - index) <= 2 && <CardFace card={c} />}
            </div>
          ))}
        </div>
        <div className="browser-nav">
          <button type="button" className="btn round" aria-label={t('cards.prev')} disabled={index === 0} onClick={() => goTo(index - 1)}>‹</button>
          <span className="browser-count" aria-live="polite">{t('cards.counter', { n: fmt(index + 1), total: fmt(cards.length) })}</span>
          <button type="button" className="btn round" aria-label={t('cards.next')} disabled={index === cards.length - 1} onClick={() => goTo(index + 1)}>›</button>
        </div>
        <p className="browser-hint">{t('cards.hint')}</p>
      </div>
    </div>
  );
}
