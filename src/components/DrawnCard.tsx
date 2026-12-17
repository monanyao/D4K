import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { Card } from '../core/types';
import { CardBack } from './CardBack';
import { CardFace } from './CardFace';

const DURATION = 750;

/** The presented card. On mount it flies in from the deck while flipping face-up. */
export function DrawnCard({ card, label, deckRef }: { card: Card; label: string; deckRef: RefObject<HTMLDivElement | null> }) {
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = inner.current;
    const deck = deckRef.current;
    if (!el || !deck || typeof el.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const to = el.getBoundingClientRect();
    const from = deck.getBoundingClientRect();
    if (!to.width || !from.width) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = from.width / to.width;
    const anim = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotateY(180deg)`, offset: 0 },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 24}px) scale(${s + (1 - s) * 0.55}) rotateY(110deg)`, offset: 0.45 },
        { transform: 'translate(0, 0) scale(1) rotateY(0deg)', offset: 1 },
      ],
      { duration: DURATION, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' },
    );
    return () => anim.cancel();
  }, [card.id, deckRef]);

  return (
    <div className="card" role="img" aria-label={label}>
      <div ref={inner} className="card-inner">
        <div className="face front"><CardFace card={card} /></div>
        <div className="face back"><CardBack /></div>
      </div>
    </div>
  );
}
