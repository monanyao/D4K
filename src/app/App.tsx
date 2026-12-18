import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background } from '../components/Background';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DeckPile } from '../components/DeckPile';
import { Flight } from '../components/Flight';
import { Gauge } from '../components/Gauge';
import { Bolt, Star } from '../components/Decor';
import { CardStyleContext } from '../components/cardContext';
import { Gear } from '../components/Gear';
import { ShuffleAnimation } from '../components/ShuffleAnimation';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { CardBrowser } from '../components/CardBrowser';
import { CardZoom } from '../components/CardZoom';
import { Hand } from '../components/Hand';
import { SettingsMenu } from '../components/SettingsMenu';
import { NumberReel } from '../components/NumberReel';
import { PlayerBadge } from '../components/PlayerBadge';
import { cardsLeftAtRoundStart, createSession, maxPerPlayer, nextRound, toggleFocus } from '../core/session';
import { RuleSwitch } from '../components/RuleSwitch';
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
  const [ruleId, setRuleId] = useState(() => getMode(DEFAULT_MODE_ID)!.defaultRule);
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [session, setSession] = useState<Session | null>(null);
  const [drawn, setDrawn] = useState<boolean[]>([]);
  const [landed, setLanded] = useState(0);
  const [flight, setFlight] = useState<FlightState | null>(null);
  const [focus, setFocus] = useState<number[][]>([]); // per player: indexes of the cards popped out of that hand
  const [confirming, setConfirming] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [zoom, setZoom] = useState<{ p: number; i: number } | null>(null); // Pokémon: a popped card shown enlarged
  const [announce, setAnnounce] = useState('');
  const [autoDraw, setAutoDraw] = useState(false); // players do not tap their icons: the cards are dealt automatically
  const [shuffling, setShuffling] = useState(false); // the deck is shuffled (animation) before the cards are dealt
  const deckRef = useRef<HTMLDivElement>(null);
  const badges = useRef<Array<HTMLButtonElement | null>>([]);

  const mode = getMode(modeId)!;
  const deckSize = useMemo(() => mode.createDeck().length, [mode]);
  const maxCards = maxPerPlayer(mode, players, deckSize);
  const fixedCards = mode.rules.find((r) => r.id === ruleId)?.fixedCards;
  const cardsEach = fixedCards ?? count; // Poker always deals 5; the chosen number comes back with the other rules

  // Theme comes from mode configuration only.
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(mode.theme)) root.style.setProperty(k, v);
    root.dataset.mode = mode.id;
  }, [mode]);

  const doneShuffling = useCallback(() => setShuffling(false), []);
  const resetPlay = () => {
    setDrawn([]);
    setLanded(0);
    setFlight(null);
    setFocus([]);
    setZoom(null);
    setAnnounce('');
  };
  const start = () => {
    const s = createSession(getMode, modeId, players, cardsEach);
    resetPlay();
    setSession(s);
    setDrawn(Array(s.players).fill(false));
    setShuffling(canAnimate()); // the deck is shuffled before the first deal
    if (canAnimate()) setAnnounce(t('play.shuffling'));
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
    setRuleId(m.defaultRule);
    setPlayers((p) => Math.min(Math.max(p, m.minPlayers), m.maxPlayers));
  };
  const changePlayers = (p: number) => {
    setPlayers(p);
    setCount((c) => Math.min(c, maxPerPlayer(mode, p, deckSize)));
  };

  const listFmt = useMemo(() => new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }), [locale]);
  const headline = useCallback(
    (hands: Session['hands'], round: number): string => {
      const r = mode.evaluate(ruleId, hands, locale, round);
      if (hands.length === 1) return t('result.single', { detail: r.details[0] });
      const names = r.winners.map((p) => t('player.name', { n: fmt(p + 1) }));
      return r.winners.length === 1 ? t('result.wins', { player: names[0] }) : t('result.match', { players: listFmt.format(names) });
    },
    [mode, ruleId, locale, t, fmt, listFmt],
  );
  const commitDraw = useCallback(
    (p: number) => {
      const next = drawn.map((x, i) => x || i === p);
      setDrawn(next);
      setLanded(0);
      setFlight(null);
      const name = t('player.name', { n: fmt(p + 1) });
      const cards = tn('dial', session?.perPlayer ?? 0);
      let msg = t('play.drew', { player: name, cards });
      if (next.every(Boolean)) msg += ` ${headline(session!.hands, session!.round)} ${t('play.allDrawn')}`; // hands appear next to every player icon
      setAnnounce(msg);
    },
    [t, tn, fmt, session, drawn, headline],
  );

  const allDrawn = drawn.length > 0 && drawn.every(Boolean);
  const result = allDrawn && session ? mode.evaluate(ruleId, session.hands, locale, session.round) : null;
  // With a winner, the winning cards (Poker / Biggest card) or the whole winning hand (Biggest hand) pop out by themselves.
  useEffect(() => {
    if (!allDrawn || !session || session.players < 2) return;
    const winning = mode.evaluate(ruleId, session.hands, 'en', session.round).winning;
    if (!canAnimate()) {
      setFocus(winning);
      return;
    }
    const id = window.setTimeout(() => setFocus(winning), 1500);
    return () => window.clearTimeout(id);
  }, [allDrawn, session, mode, ruleId]);
  const canNext = session !== null && allDrawn && nextRound(session) !== null;
  const goNext = () => {
    const s = session && nextRound(session);
    if (!s) return;
    setSession(s);
    setDrawn(Array(s.players).fill(false));
    setLanded(0);
    setFlight(null);
    setFocus([]);
    setZoom(null);
    setShuffling(canAnimate()); // shuffle the rest of the deck, then deal again
    setAnnounce(t(canAnimate() ? 'play.shuffling' : 'round.started', { n: fmt(s.round + 1) }));
  };

  const onPlayer = (p: number) => {
    if (!session || flight || shuffling) return;
    if (!drawn[p]) {
      const deck = deckRef.current?.getBoundingClientRect();
      const icon = badges.current[p]?.getBoundingClientRect();
      if (canAnimate() && deck && icon && deck.width > 0 && icon.width > 0) setFlight({ player: p, from: deck, to: icon });
      else commitDraw(p);
    } else if (!allDrawn) {
      setAnnounce(t('play.waiting'));
    }
  };

  // Auto-draw: once the deck is shuffled the players draw one after another without being tapped.
  useEffect(() => {
    if (!autoDraw || !session || shuffling || flight) return;
    const p = drawn.findIndex((d) => !d);
    if (p >= 0 && drawn.length === session.players) onPlayer(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDraw, session, shuffling, flight, drawn]);

  const toggle = (p: number, i: number) => {
    if (modeId === 'pokemon' && (focus[p] ?? []).includes(i)) {
      setZoom({ p, i }); // a popped Pokémon card: touching it again enlarges it
      return;
    }
    const next = toggleFocus(focus[p] ?? [], i);
    setFocus((f) => {
      const c = f.slice();
      c[p] = next;
      return c;
    });
    const label = mode.cardLabel(session!.hands[p][i], locale, session!.round);
    setAnnounce(t(next.includes(i) ? 'hand.picked' : 'hand.putBack', { label }));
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
          <div className="tools">
            {modeId === 'pokemon' && (
              <button type="button" className="btn round cards-btn" aria-label={t('cards.open')} title={t('cards.open')} onClick={() => setBrowsing(true)}>
                <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true" focusable="false">
                  <rect x="6" y="14" width="30" height="42" rx="4" transform="rotate(-12 21 35)" fill="#fff6cf" stroke="currentColor" strokeWidth="4" />
                  <rect x="26" y="10" width="30" height="42" rx="4" transform="rotate(10 41 31)" fill="#ffcb05" stroke="currentColor" strokeWidth="4" />
                </svg>
              </button>
            )}
            <SettingsMenu />
          </div>
        </div>
        <header className="brand">
          <div className="plaque">
            {modeId === 'pokemon' ? <Bolt className="gauge bolt" /> : <Gauge />}
            <h1>{t('app.title')}</h1>
            {modeId === 'pokemon' ? <Bolt className="gauge bolt flip" /> : <Gauge delay={-1.4} />}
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
            value={cardsEach}
            min={mode.minDraw}
            max={maxCards}
            locked={fixedCards !== undefined}
            onChange={setCount}
            label={t('dial.label')}
            incLabel={t('dial.inc')}
            decLabel={t('dial.dec')}
            valueText={(n) => tn('dial', n)}
          />
        </div>
        <RuleSwitch rules={mode.rules} value={ruleId} onChange={setRuleId} />
        <div className="autodraw">
          <ToggleSwitch checked={autoDraw} onChange={setAutoDraw} label={t('auto.label')} onText={t('toggle.on')} offText={t('toggle.off')} />
        </div>
        <button type="button" className="btn primary big start" onClick={start}>
          {modeId === 'pokemon' ? (
            <Star className="start-gear" />
          ) : (
            <svg className="start-gear" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
              <g fill="currentColor" style={{ ['--gear-hole' as string]: 'transparent' }}><Gear cx={50} cy={50} r={46} teeth={10} hole={0.35} /></g>
            </svg>
          )}
          {t('action.start')}
        </button>
      </main>
    );
  } else {
    const dealtCount = drawn.filter(Boolean).length * session.perPlayer;
    const remaining = Math.max(0, cardsLeftAtRoundStart(session) - dealtCount - landed);
    body = (
      <main className="screen play">
        <div className="toprow">
          <div className="row">
            <button type="button" className="btn" onClick={home}>{t('action.home')}</button>
            <button type="button" className="btn" onClick={() => setConfirming(true)}>{t('action.restart')}</button>
          </div>
          <div className="tools">
            {modeId === 'pokemon' && (
              <button type="button" className="btn round cards-btn" aria-label={t('cards.open')} title={t('cards.open')} onClick={() => setBrowsing(true)}>
                <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true" focusable="false">
                  <rect x="6" y="14" width="30" height="42" rx="4" transform="rotate(-12 21 35)" fill="#fff6cf" stroke="currentColor" strokeWidth="4" />
                  <rect x="26" y="10" width="30" height="42" rx="4" transform="rotate(10 41 31)" fill="#ffcb05" stroke="currentColor" strokeWidth="4" />
                </svg>
              </button>
            )}
            <SettingsMenu />
          </div>
        </div>
        <div className="info">
        <div className="deckrow">
          <DeckPile ref={deckRef} remaining={remaining} />
          {result && (
            <div className="result">
              <p className="verdict" title={headline(session.hands, session.round)}>{headline(session.hands, session.round)}</p>
              {session.players > 1 && (
                <p className="details" title={result.details.map((d, p) => t('result.line', { n: fmt(p + 1), detail: d })).join(' · ')}>{result.details.map((d, p) => t('result.line', { n: fmt(p + 1), detail: d })).join(' · ')}</p>
              )}
            </div>
          )}
        </div>
        <div className="hint-row">
          <p className="hint-line">{allDrawn ? t('hand.hint') : shuffling ? t('play.shuffling') : autoDraw ? t('play.dealing') : t('play.hintDraw')}</p>
          {canNext && <button type="button" className="btn primary next" onClick={goNext}>{t('round.next')}</button>}
          {allDrawn && !canNext && <p className="hint-line">{t('round.noMore')}</p>}
        </div>
        </div>
        <div className="arena">
          {(['left', 'right'] as const).map((side) => {
            const seats = session.hands.map((_, p) => p).filter((p) => (p % 2 === 0) === (side === 'left'));
            if (seats.length === 0) return null;
            return (
              <div key={side} className={`side ${side}`}>
                {seats.map((p) => (
                  <div key={p} className="seat">
                    <PlayerBadge
                      ref={(el) => {
                        badges.current[p] = el;
                      }}
                      index={p}
                      side={p % 2 === 0 ? 'left' : 'right'}
                      winner={result?.winners.includes(p) ?? false}
                      drawn={drawn[p] ? session.perPlayer : null}
                      busy={flight !== null || shuffling || autoDraw}
                      onClick={() => onPlayer(p)}
                    />
                    <div className="seat-hand">
                      {allDrawn && (
                        <Hand
                          side={p % 2 === 0 ? 'left' : 'right'}
                          cards={session.hands[p]}
                          labels={session.hands[p].map((c) => mode.cardLabel(c, locale, session.round))}
                          label={t('player.name', { n: fmt(p + 1) })}
                          focus={focus[p] ?? []}
                          caption={(focus[p] ?? []).length === 1 ? mode.cardLabel(session.hands[p][focus[p][0]], locale, session.round) : result?.details[p] ?? ''}
                          onToggle={(i) => toggle(p, i)}
                          onClear={() => setFocus((f) => f.map((x, k) => (k === p ? [] : x)))}
                          getOrigin={() => badges.current[p]?.getBoundingClientRect() ?? null}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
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
        {shuffling && <ShuffleAnimation onDone={doneShuffling} />}
        {zoom && session.hands[zoom.p]?.[zoom.i] && (
          <CardZoom
            card={session.hands[zoom.p][zoom.i]}
            label={mode.cardLabel(session.hands[zoom.p][zoom.i], locale, session.round)}
            onClose={() => {
              const { p, i } = zoom;
              setFocus((f) => f.map((x, k) => (k === p ? x.filter((j) => j !== i) : x)));
              setZoom(null);
              setAnnounce(t('hand.putBack', { label: mode.cardLabel(session.hands[p][i], locale, session.round) }));
            }}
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

  const browser = browsing && (
    <CardBrowser cards={mode.createDeck()} labelOf={(c) => mode.cardLabel(c, locale, session?.round ?? 0)} onClose={() => setBrowsing(false)} />
  );

  return (
    <CardStyleContext.Provider value={{ modeId, level: (session?.round ?? 0) + 1 }}>
      <Background />
      <div className="shell">
        {body}
        {browser}
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      </div>
    </CardStyleContext.Provider>
  );
}
