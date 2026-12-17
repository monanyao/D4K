import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { computeLayout, type Side } from '../core/handLayout';
import type { Card } from '../core/types';
import { useI18n } from '../i18n';
import { CardBack } from './CardBack';
import { CardFace } from './CardFace';

type Props = {
  side: Side;
  cards: Card[];
  labels: string[];
  /** Indexes of the cards popped out of this hand. */
  focus: number[];
  /** Text shown above the hand while cards are popped. */
  caption: string;
  /** Accessible group name, e.g. "Player 1". */
  label: string;
  onToggle: (i: number) => void;
  onClear: () => void;
  /** Where cards fly out from (the selected player's badge). */
  getOrigin: () => DOMRect | null;
};

const FALLBACK = { w: 320, h: 400 };

/** One player's cards fanned like a hand (no hand drawn). Tapping a card pops it out of the hand. */
export function Hand({ side, cards, labels, label, focus, caption, onToggle, onClear, getOrigin }: Props) {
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
    const d = getOrigin();
    if (d && d.width > 0) setDeck({ cx: d.left + d.width / 2 - r.left, cy: d.top + d.height / 2 - r.top, w: d.width });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const id2 = window.setTimeout(() => setSettled(true), 600 + stagger * n);
    return () => {
      cancelAnimationFrame(id1);
      clearTimeout(id2);
    };
  }, [n, stagger]);

  if (!size) return <div ref={table} className="table" />;
  const L = computeLayout(size.w, size.h, n, side);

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
    else if (e.key === 'Escape' && focus.length > 0) onClear();
    else return;
    e.preventDefault();
  };

  return (
    <div ref={table} className="table" role="group" aria-label={`${label} – ${t('hand.label')}`} onKeyDown={onKeyDown}>
      {focus.length > 0 && L.captionH > 0 && (
        <div className="focus-caption" aria-hidden="true">
          {caption}
        </div>
      )}
      {cards.map((card, i) => {
        const p = L.places[i];
        const isFocus = focus.includes(i);
        const delay = settled ? 0 : i * stagger;
        let transform: string;
        let flip = 0;
        if (!dealt && deck) {
          const s = deck.w / L.cardW;
          transform = `translate(${deck.cx - L.cardW / 2}px, ${deck.cy - L.cardH / 2}px) rotate(0deg) scale(${s})`;
          flip = 180;
        } else if (isFocus) {
          const q = L.pop(i);
          transform = `translate(${q.cx - L.cardW / 2}px, ${q.cy - L.cardH / 2}px) rotate(${q.angle}deg) scale(${q.scale})`;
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
            style={{ width: L.cardW, height: L.cardH, transform, zIndex: isFocus ? 10000 + p.z : p.z, transitionDelay: `${delay}ms` }}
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
