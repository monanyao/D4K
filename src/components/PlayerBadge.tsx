import { forwardRef } from 'react';
import { useI18n } from '../i18n';

const HATS = ['#b87333', '#2b7a73', '#8a3b6e', '#4d6a8c'];

/** Steampunk player avatar: goggles + top hat. The number is printed on the badge (colour is never the only cue). */
export const PlayerBadge = forwardRef<HTMLButtonElement, {
  index: number;
  side: 'left' | 'right';
  winner?: boolean;
  drawn: number | null; // null = hasn't drawn yet, otherwise number of cards held
  busy: boolean;
  onClick: () => void;
}>(function PlayerBadge({ index, side, winner = false, drawn, busy, onClick }, ref) {
  const { t, tn, fmt } = useI18n();
  const name = t('player.name', { n: fmt(index + 1) });
  const status = drawn === null ? t('player.draw') : tn('dial', drawn);
  const win = winner ? `, ${t('player.winner')}` : '';
  const hat = HATS[index % HATS.length];
  return (
    <button
      ref={ref}
      type="button"
      className={`player ${side}${drawn === null ? ' todo' : ''}${winner ? ' winner' : ''}`}
      aria-label={`${name}: ${status}${win}`}
      title={`${name}: ${status}${win}`}
      disabled={busy}
      onClick={onClick}
    >
      <svg className="avatar" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <circle cx="32" cy="32" r="30" fill="#2a1a0e" stroke="var(--c-brass)" strokeWidth="4" />
        <rect x="19" y="10" width="26" height="17" rx="3" fill={hat} stroke="#1b0e04" strokeWidth="2" />
        <rect x="14" y="25" width="36" height="5" rx="2.5" fill={hat} stroke="#1b0e04" strokeWidth="2" />
        <circle cx="32" cy="42" r="14" fill="#f1d3a8" stroke="#1b0e04" strokeWidth="2" />
        <circle cx="26" cy="39" r="6" fill="#cfe7e3" stroke="var(--c-brass)" strokeWidth="3" />
        <circle cx="38" cy="39" r="6" fill="#cfe7e3" stroke="var(--c-brass)" strokeWidth="3" />
        <path d="M32 39 H32" stroke="var(--c-brass)" strokeWidth="3" />
        <path d="M27 50 Q32 54 37 50" fill="none" stroke="#1b0e04" strokeWidth="2" strokeLinecap="round" />
        <circle cx="52" cy="12" r="10" fill="var(--c-brass)" stroke="#1b0e04" strokeWidth="2" />
        <text x="52" y="12" textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fontFamily="Georgia, serif" fill="#1b0e04">{index + 1}</text>
      </svg>
      <span className="player-text">
        <span className="player-name">{name}</span>
        <span className="player-status">{drawn === null ? status : `${winner ? '★' : '✓'} ${fmt(drawn)}`}</span>
      </span>
    </button>
  );
});
