import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { CardBack } from './CardBack';

const CARDS = 10;
export const SHUFFLE_MS = 1900;

/** The deck is riffle-shuffled in the middle of the screen (two halves interleave twice), then `onDone` fires. */
export function ShuffleAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const id = window.setTimeout(onDone, SHUFFLE_MS);
    return () => window.clearTimeout(id);
  }, [onDone]);
  return (
    <div className="shuffle" aria-hidden="true">
      <div className="shuffle-stage">
        {Array.from({ length: CARDS }, (_, i) => (
          <span key={i} className={`sh-card ${i % 2 ? 'r' : 'l'}`} style={{ ['--i' as string]: i }}>
            <CardBack />
          </span>
        ))}
      </div>
      <p className="shuffle-text">{t('play.shuffling')}</p>
    </div>
  );
}
