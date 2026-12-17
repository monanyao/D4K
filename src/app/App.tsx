import { useCallback, useEffect, useRef, useState } from 'react';
import { DeckPile } from '../components/DeckPile';
import { Background } from '../components/Background';
import { Gear } from '../components/Gear';
import { Gauge } from '../components/Gauge';
import { Hand } from '../components/Hand';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NumberReel } from '../components/NumberReel';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { createSession, toggleFocus } from '../core/session';
import type { Session } from '../core/types';
import { useI18n } from '../i18n';
import { DEFAULT_MODE_ID, getMode, listModes } from '../modes/registry';

const DEFAULT_COUNT = 5;

export function App() {
  const { t, locale } = useI18n();
  const [modeId, setModeId] = useState(DEFAULT_MODE_ID);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [session, setSession] = useState<Session | null>(null);
  const [confirming, setConfirming] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [dealt, setDealt] = useState(false);
  const [deal, setDeal] = useState(0); // bumps on every new deal so the hand remounts
  const [announce, setAnnounce] = useState('');
  const onDealt = useCallback(() => setDealt(true), []);

  const mode = getMode(modeId)!;

  // Theme comes from mode configuration only.
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(mode.theme)) root.style.setProperty(k, v);
  }, [mode]);

  const start = () => {
    setSession(createSession(getMode, modeId, count));
    setFocus(null);
    setDealt(false);
    setAnnounce('');
    setDeal((d) => d + 1);
  };
  const home = () => {
    setSession(null);
    setConfirming(false);
    setFocus(null);
  };
  const toggle = (i: number) => {
    const next = toggleFocus(focus, i);
    setFocus(next);
    const label = mode.cardLabel(session!.cards[next ?? i], locale);
    setAnnounce(t(next === null ? 'hand.putBack' : 'hand.picked', { label }));
  };
  const chooseMode = (id: string) => {
    setSession(null);
    setModeId(id);
    setCount((c) => Math.min(c, getMode(id)!.maxDraw));
  };

  let body;
  if (!session) {
    body = (
      <main className="screen home">
        <header className="brand">
          <div className="plaque">
            <Gauge />
            <h1>{t('app.title')}</h1>
            <Gauge delay={-1.4} />
          </div>
          <p className="tagline">{t('app.tagline')}</p>
        </header>
        <div className="modes" role="group" aria-label={t('mode.label')}>
          {listModes().map((m) => (
            <button key={m.id} type="button" className="btn chip" aria-pressed={m.id === modeId} onClick={() => chooseMode(m.id)}>
              {t(m.nameKey as 'mode.classic')}
            </button>
          ))}
        </div>
        <NumberReel value={count} min={mode.minDraw} max={mode.maxDraw} onChange={setCount} />
        <button type="button" className="btn primary big start" onClick={start}>
          <svg className="start-gear" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <g fill="currentColor" style={{ ['--gear-hole' as string]: 'transparent' }}><Gear cx={50} cy={50} r={46} teeth={10} hole={0.35} /></g>
          </svg>
          {t('action.start')}
        </button>
      </main>
    );
  } else {
    const labels = session.cards.map((c) => mode.cardLabel(c, locale));
    body = (
      <main className="screen play">
        <div className="play-bar">
          <button type="button" className="btn" onClick={home}>{t('action.home')}</button>
          <DeckPile ref={deckRef} remaining={dealt ? 0 : session.cards.length} />
          <button type="button" className="btn" onClick={() => setConfirming(true)}>{t('action.restart')}</button>
        </div>
        <Hand
          key={deal}
          cards={session.cards}
          labels={labels}
          focus={focus}
          onToggle={toggle}
          onClear={() => setFocus(null)}
          deckRef={deckRef}
          onDealt={onDealt}
        />
        <div className="sr-only" role="status" aria-live="polite">{announce}</div>
        {confirming && (
          <ConfirmDialog
            message={t('confirm.restart')}
            confirmLabel={t('action.restart')}
            cancelLabel={t('action.cancel')}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              setConfirming(false);
              start();
            }}
          />
        )}
      </main>
    );
  }

  return (
    <>
    <Background />
    <div className="shell">
      <div className="topbar">
        <LanguageSwitcher />
      </div>
      {body}
    </div>
    </>
  );
}
