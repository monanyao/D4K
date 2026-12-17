import { forwardRef } from 'react';
import { useI18n } from '../i18n';
import { CardBack } from './CardBack';

/** The deck the cards are taken from: a small stack of card backs plus how many are left. */
export const DeckPile = forwardRef<HTMLDivElement, { remaining: number }>(function DeckPile({ remaining }, ref) {
  const { t, fmt } = useI18n();
  const layers = Math.min(remaining, 3);
  return (
    <div className="deck" title={remaining ? t('deck.left', { n: fmt(remaining) }) : t('deck.empty')}>
      <div ref={ref} className={`pile${remaining === 0 ? ' empty' : ''}`}>
        {Array.from({ length: layers }, (_, i) => (
          <div key={i} className="pile-card" style={{ transform: `translate(${(layers - 1 - i) * 2}px, ${(layers - 1 - i) * -2}px)` }}>
            <CardBack />
          </div>
        ))}
      </div>
      <span className="deck-left">{remaining ? t('deck.left', { n: fmt(remaining) }) : t('deck.empty')}</span>
    </div>
  );
});
