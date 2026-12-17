import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { computeLayout } from '../core/handLayout';
import type { Card } from '../core/types';
import { useI18n } from '../i18n';
import { CardBack } from './CardBack';
import { CardFace } from './CardFace';

type Props = {
  cards: Card[];
  labels: string[];
  focus: number | null;
  onToggle: (i: number) => void;
  onClear: () => void;
  deckRef: RefObject<HTMLDivElement | null>;
  onDealt: () => void;
};

const FALLBACK = { w: 320, h: 400 };

/** The dealt cards fanned like a hand (no hand drawn). Tap pops a card out to the focus area. */
export function Hand({ cards, labels, focus, onToggle, onClear, deckRef, onDealt }: Props) {
  const { t } = useI18n();
  const table = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [dealt, setDealt] = useState(false);
  const [settled, setSettled] = useState(false);
  const [deck, setDeck] = useState<{ cx: number; cy: number; w: number } | null>(null);
  const [tab, setTab] = useState(0);

  const measure = useCallback(() => {
    const el = table.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setSize(r.width > 0 && r.height > 0 ? { w: r.width, h: r.height } : FALLBACK);
    const d = deckRef.current?.getBoundingClientRect();
    if (d && d.width > 0) setDeck({ cx: d.left + d.width / 2 - r.left, cy: d.top + d.height / 2 - r.top, w: d.width });
  }, [deckRef]);

  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(table.current!);
    return () => ro.disconnect();
  }, [measure]);

  // Deal: cards start on the deck, then fly into the hand (staggered) while flipping face-up.
  const n = cards.length;
  const stagger = Math.min(70, 900 / n);
  useEffect(() => {
    const id1 = requestAnimationFrame(() => requestAnimationFrame(() => setDealt(true)));
    const id2 = window.setTimeout(() => {
      setSettled(true);
      onDealt();
    }, 600 + stagger * n);
    return () => {
      cancelAnimationFrame(id1);
      clearTimeout(id2);
    };
  }, [n, stagger, onDealt]);

  if (!size) return <div ref={table} className="table" />;
  const L = computeLayout(size.w, size.h, n);

  const move = (to: number) => {
    const i = (to + n) % n;
    setTab(i);
    buttons.current[i]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const cur = buttons.current.findIndex((b) => b === document.activeElement);
    const i = cur < 0 ? tab : cur;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(n - 1);
    else if (e.key === 'Escape' && focus !== null) onClear();
    else return;
    e.preventDefault();
  };

  return (
    <div ref={table} className="table" role="group" aria-label={t('hand.label')} onKeyDown={onKeyDown}>
      {focus === null ? (
        <div
          className="slot"
          aria-hidden="true"
          style={{ left: L.focus.cx - L.focus.w / 2, top: L.focus.cy - L.focus.h / 2, width: L.focus.w, height: L.focus.h }}
        >
          <span>{t('hand.hint')}</span>
        </div>
      ) : (
        <div className="focus-caption" aria-hidden="true" style={{ top: L.captionY, left: L.focus.cx - L.focus.w, width: L.focus.w * 2 }}>
          {labels[focus]}
        </div>
      )}
      {cards.map((card, i) => {
        const p = L.places[i];
        const isFocus = focus === i;
        const delay = settled ? 0 : i * stagger;
        let transform: string;
        let flip = 0;
        if (!dealt && deck) {
          const s = deck.w / L.cardW;
          transform = `translate(${deck.cx - L.cardW / 2}px, ${deck.cy - L.cardH / 2}px) scale(${s})`;
          flip = 180;
        } else if (isFocus) {
          transform = `translate(${L.focus.cx - L.cardW / 2}px, ${L.focus.cy - L.cardH / 2}px) scale(${L.focus.h / L.cardH})`;
        } else {
          transform = `translate(${p.cx - L.cardW / 2}px, ${p.cy - L.cardH / 2}px) rotate(${p.angle}deg)`;
        }
        return (
          <button
            key={card.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            className={`hcard${isFocus ? ' focused' : ''}`}
            aria-pressed={isFocus}
            aria-label={labels[i]}
            tabIndex={i === tab ? 0 : -1}
            onFocus={() => setTab(i)}
            onClick={() => onToggle(i)}
            style={{ width: L.cardW, height: L.cardH, transform, zIndex: isFocus ? 10000 : p.z, transitionDelay: `${delay}ms` }}
          >
            <span className="hflip" style={{ transform: `rotateY(${flip}deg)`, transitionDelay: `${delay}ms` }}>
              <span className="face front"><CardFace card={card} /></span>
              <span className="face back"><CardBack /></span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
