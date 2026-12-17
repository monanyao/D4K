import { useEffect, useRef, useState } from 'react';
import { DeckPile } from '../components/DeckPile';
import { DrawnCard } from '../components/DrawnCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Dial } from '../components/Dial';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { createSession, currentCard, drawCard, isFinished, remaining } from '../core/session';
import type { Session } from '../core/types';
import { useI18n } from '../i18n';
import { DEFAULT_MODE_ID, getMode, listModes } from '../modes/registry';

const DEFAULT_COUNT = 5;

export function App() {
  const { t, fmt, locale } = useI18n();
  const [modeId, setModeId] = useState(DEFAULT_MODE_ID);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [session, setSession] = useState<Session | null>(null);
  const [confirming, setConfirming] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);

  const mode = getMode(modeId)!;

  // Theme comes from mode configuration only.
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(mode.theme)) root.style.setProperty(k, v);
  }, [mode]);

  const start = () => setSession(createSession(getMode, modeId, count));
  const home = () => {
    setSession(null);
    setConfirming(false);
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
          <h1>{t('app.title')}</h1>
          <p>{t('app.tagline')}</p>
        </header>
        <div className="modes" role="group" aria-label={t('mode.label')}>
          {listModes().map((m) => (
            <button key={m.id} type="button" className="btn chip" aria-pressed={m.id === modeId} onClick={() => chooseMode(m.id)}>
              {t(m.nameKey as 'mode.classic')}
            </button>
          ))}
        </div>
        <Dial value={count} min={mode.minDraw} max={mode.maxDraw} onChange={setCount} />
        <button type="button" className="btn primary big start" onClick={start}>
          {t('action.start')}
        </button>
      </main>
    );
  } else {
    const card = currentCard(session);
    const left = remaining(session);
    const done = isFinished(session);
    const label = card ? mode.cardLabel(card, locale) : '';
    const n = session.cards.length;
    const announce = card
      ? t('play.announce', { i: fmt(session.drawn), n: fmt(n), label }) + (done ? ` ${t('end.body', { n: fmt(n) })}` : '')
      : '';
    body = (
      <main className="screen play">
        {done ? (
          <div className="play-bar finished">
            <strong>{t('end.title')}</strong>
            <span>{t('end.body', { n: fmt(n) })}</span>
          </div>
        ) : (
          <div className="play-bar">
            <button type="button" className="btn" onClick={home}>{t('action.home')}</button>
            <DeckPile ref={deckRef} remaining={left} />
            <button type="button" className="btn" onClick={() => setConfirming(true)}>{t('action.restart')}</button>
          </div>
        )}
        <div className="stage">
          {card ? <DrawnCard key={session.drawn} card={card} label={label} deckRef={deckRef} /> : <div className="slot" aria-hidden="true" />}
        </div>
        {done ? (
          <div className="nav">
            <button type="button" className="btn big" onClick={home}>{t('action.home')}</button>
            <button type="button" className="btn primary big" onClick={start}>{t('action.playAgain')}</button>
          </div>
        ) : (
          <div className="nav">
            <button type="button" className="btn primary big draw" onClick={() => setSession(drawCard(session))}>
              {t(session.drawn === 0 ? 'action.draw' : 'action.drawAgain')}
            </button>
          </div>
        )}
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
    <div className="shell">
      <div className="topbar">
        <LanguageSwitcher />
      </div>
      {body}
    </div>
  );
}
