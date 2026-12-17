import { useEffect, useRef } from 'react';
import type { Card } from '../core/types';
import { useI18n } from '../i18n';
import { CardFace } from './CardFace';

/** The card enlarged to fit the screen. Touching it (or Esc) closes it and the card goes back into the hand. */
export function CardZoom({ card, label, onClose }: { card: Card; label: string; onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => previous?.focus?.();
  }, []);
  return (
    <div className="overlay zoom" role="dialog" aria-modal="true" aria-label={label}>
      <button
        ref={ref}
        type="button"
        className="zoom-card"
        aria-label={`${label}. ${t('zoom.hint')}`}
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
      >
        <CardFace card={card} />
      </button>
      <p className="zoom-hint">{t('zoom.hint')}</p>
    </div>
  );
}
