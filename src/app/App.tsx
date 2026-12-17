import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background } from '../components/Background';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DeckPile } from '../components/DeckPile';
import { Flight } from '../components/Flight';
import { Gauge } from '../components/Gauge';
import { Gear } from '../components/Gear';
import { Hand } from '../components/Hand';
import { SettingsMenu } from '../components/SettingsMenu';
import { NumberReel } from '../components/NumberReel';
import { PlayerBadge } from '../components/PlayerBadge';
import { createSession, maxPerPlayer, toggleFocus } from '../core/session';
import type { Session } from '../core/types';
import { useI18n } from '../i18n';
import { DEFAULT_MODE_ID, getMode, listModes } from '../modes/registry';

const DEFAULT_PLAYERS = 2;
const DEFAULT_COUNT = 5;

type FlightState = { player: number; from: DOMRect; to: DOMRect };

const canAnimate = () =>
  typeof Element !== 'undefined' &&
  typeof Element.prototype.animate === 'function' &&
  !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

export function App() {
  const { t, tn, fmt, locale, announcement } = useI18n();
  const [modeId, setModeId] = useState(DEFAULT_MODE_ID);
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [session, setSession] = useState<Session | null>(null);
  const [drawn, setDrawn] = useState<boolean[]>([]);
  const [landed, setLanded] = useState(0);
  const [flight, setFlight] = useState<FlightState | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [announce, setAnnounce] = useState('');
  const deckRef = useRef<HTMLDivElement>(null);
  const badges = useRef<Array<HTMLButtonElement | null>>([]);

  const mode = getMode(modeId)!;
  const deckSize = useMemo(() => mode.createDeck().length, [mode]);
  const maxCards = maxPerPlayer(mode, players, deckSize);

  // Theme comes from mode configuration only.
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(mode.theme)) root.style.setProperty(k, v);
  }, [mode]);

  const resetPlay = () => {
    setDrawn([]);
    setLanded(0);
    setFlight(null);
    setViewing(null);
    setFocus(null);
    setAnnounce('');
  };
  const start = () => {
    const s = createSession(getMode, modeId, players, count);
    resetPlay();
    setSession(s);
    setDrawn(Array(s.players).fill(false));
  };
  const home = () => {
    setSession(null);
    setConfirming(false);
    resetPlay();
  };
  const chooseMode = (id: string) => {
    setSession(null);
    setModeId(id);
    const m = getMode(id)!;
    setPlayers((p) => Math.min(Math.max(p, m.minPlayers), m.maxPlayers));
  };
  const changePlayers = (p: number) => {
    setPlayers(p);
    setCount((c) => Math.min(c, maxPerPlayer(mode, p, deckSize)));
  };

  const commitDraw = useCallback(
    (p: number) => {
      const next = drawn.map((x, i) => x || i === p);
      setDrawn(next);
      setLanded(0);
      setFlight(null);
      const name = t('player.name', { n: fmt(p + 1) });
      const cards = tn('dial', session?.perPlayer ?? 0);
      let msg = t('play.drew', { player: name, cards });
      if (next.every(Boolean)) {
        // everyone has drawn: present the last drawer's cards in hand format right away
        setViewing(p);
        setFocus(null);
        msg += ` ${t('play.viewing', { player: name, cards })}`;
      }
      setAnnounce(msg);
    },
    [t, tn, fmt, session, drawn],
  );

  const allDrawn = drawn.length > 0 && drawn.every(Boolean);

  const onPlayer = (p: number) => {
    if (!session || flight) return;
    if (!drawn[p]) {
      const deck = deckRef.current?.getBoundingClientRect();
      const icon = badges.current[p]?.getBoundingClientRect();
      if (canAnimate() && deck && icon && deck.width > 0 && icon.width > 0) setFlight({ player: p, from: deck, to: icon });
      else commitDraw(p);
    } else if (allDrawn) {
      const next = viewing === p ? null : p;
      setViewing(next);
      setFocus(null);
      setAnnounce(next === null ? '' : t('play.viewing', { player: t('player.name', { n: fmt(p + 1) }), cards: tn('dial', session.perPlayer) }));
    } else {
      setAnnounce(t('play.waiting'));
    }
  };

  const toggle = (i: number) => {
    const next = toggleFocus(focus, i);
    setFocus(next);
    const hand = session!.hands[viewing!];
    const label = mode.cardLabel(hand[next ?? i], locale);
    setAnnounce(t(next === null ? 'hand.putBack' : 'hand.picked', { label }));
  };

  let body;
  if (!session) {
    body = (
      <main className="screen home">
        <div className="toprow">
          <div className="modes" role="group" aria-label={t('mode.label')}>
            {listModes().map((m) => (
              <button key={m.id} type="button" className="btn chip" aria-pressed={m.id === modeId} onClick={() => chooseMode(m.id)}>
                {t(m.nameKey as 'mode.classic')}
              </button>
            ))}
          </div>
          <SettingsMenu />
        </div>
        <header className="brand">
          <div className="plaque">
            <Gauge />
            <h1>{t('app.title')}</h1>
            <Gauge delay={-1.4} />
          </div>
          <p className="tagline">{t('app.tagline')}</p>
        </header>
        <div className="reels">
          <NumberReel
            value={players}
            min={mode.minPlayers}
            max={mode.maxPlayers}
            onChange={changePlayers}
            label={t('players.label')}
            incLabel={t('players.inc')}
            decLabel={t('players.dec')}
            valueText={(n) => t(n === 1 ? 'players.one' : 'players.other', { n: fmt(n) })}
          />
          <NumberReel
            value={count}
            min={mode.minDraw}
            max={maxCards}
            onChange={setCount}
            label={t('dial.label')}
            incLabel={t('dial.inc')}
            decLabel={t('dial.dec')}
            valueText={(n) => tn('dial', n)}
          />
        </div>
        <button type="button" className="btn primary big start" onClick={start}>
          <svg className="start-gear" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <g fill="currentColor" style={{ ['--gear-hole' as string]: 'transparent' }}><Gear cx={50} cy={50} r={46} teeth={10} hole={0.35} /></g>
          </svg>
          {t('action.start')}
        </button>
      </main>
    );
  } else {
    const dealtCount = drawn.filter(Boolean).length * session.perPlayer;
    const remaining = Math.max(0, session.deckSize - dealtCount - landed);
    const showHand = allDrawn && viewing !== null;
    const hand = showHand ? session.hands[viewing!] : [];
    body = (
      <main className="screen play">
        <div className="toprow">
          <div className="row">
            <button type="button" className="btn" onClick={home}>{t('action.home')}</button>
            <button type="button" className="btn" onClick={() => setConfirming(true)}>{t('action.restart')}</button>
          </div>
          <SettingsMenu />
        </div>
        <div className="deckrow">
          <DeckPile ref={deckRef} remaining={remaining} />
        </div>
        <div className="arena">
          {(['left', 'right'] as const).map((side) => (
            <div key={side} className={`side ${side}`} role="group" aria-label={t('players.label')}>
              {session.hands.map((_, p) =>
                (p % 2 === 0) === (side === 'left') ? (
                  <PlayerBadge
                    key={p}
                    ref={(el) => {
                      badges.current[p] = el;
                    }}
                    index={p}
                    drawn={drawn[p] ? session.perPlayer : null}
                    selected={viewing === p}
                    busy={flight !== null}
                    onClick={() => onPlayer(p)}
                  />
                ) : null,
              )}
            </div>
          ))}
          {showHand ? (
            <Hand
              key={`${viewing}`}
              cards={hand}
              labels={hand.map((c) => mode.cardLabel(c, locale))}
              focus={focus}
              onToggle={toggle}
              onClear={() => setFocus(null)}
              getOrigin={() => badges.current[viewing!]?.getBoundingClientRect() ?? null}
            />
          ) : (
            <div className="table">
              <div className="hint-panel">
                <span>{allDrawn ? t('play.hintView') : t('play.hintDraw')}</span>
              </div>
            </div>
          )}
        </div>
        <div className="sr-only" role="status" aria-live="polite">{announce}</div>
        {flight && (
          <Flight
            key={flight.player}
            from={flight.from}
            to={flight.to}
            count={session.perPlayer}
            onLand={(w) => setLanded((l) => l + w)}
            onDone={() => commitDraw(flight.player)}
          />
        )}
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
        {body}
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      </div>
    </>
  );
}
