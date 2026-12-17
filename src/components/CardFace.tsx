import type { Card } from '../core/types';
import { useCardStyle } from './cardContext';
import { Gear } from './Gear';
import { PokemonFace } from './PokemonFace';
import { Suit } from './Suit';

const PIPS: Record<string, Array<[number, number]>> = {
  A: [[0.5, 0.5]],
  '2': [[0.5, 0], [0.5, 1]],
  '3': [[0.5, 0], [0.5, 0.5], [0.5, 1]],
  '4': [[0, 0], [1, 0], [0, 1], [1, 1]],
  '5': [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]],
  '6': [[0, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '7': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '8': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1]],
  '9': [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [0.5, 0.5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  '10': [[0, 0], [1, 0], [0.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [0.5, 5 / 6], [0, 1], [1, 1]],
};

const W = 250;
const H = 350;
const SERIF = 'Georgia, "Times New Roman", "Songti SC", serif';

function Crown({ x, y, points, w }: { x: number; y: number; points: number; w: number }) {
  const h = w * 0.55;
  const step = w / (points - 1);
  const left = x - w / 2;
  let d = `M${left} ${y + h}`;
  for (let i = 0; i < points; i++) {
    d += ` L${left + i * step} ${y}`;
    if (i < points - 1) d += ` L${left + i * step + step / 2} ${y + h * 0.45}`;
  }
  d += ` L${left + w} ${y + h}Z`;
  return <path d={d} />;
}

function Corner({ card, color, flip }: { card: Card; color: string; flip?: boolean }) {
  const label = card.rank;
  const small = label.length > 1;
  return (
    <g fill={color} transform={flip ? `rotate(180 ${W / 2} ${H / 2})` : undefined}>
      <text x="38" y="58" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize={small ? 34 : 42}>
        {label}
      </text>
      <Suit suit={card.suit as string} x={38} y={86} size={28} />
    </g>
  );
}

function Joker({ id }: { id: string }) {
  const red = id === 'JOKER-1';
  const main = red ? 'var(--c-red)' : 'var(--c-black)';
  const second = red ? '#7a1f5c' : '#1a6b73';
  return (
    <g>
      <g fill={second} opacity="0.9">
        <Gear cx={125} cy={190} r={78} teeth={14} hole={0.55} />
      </g>
      <g fill={main}>
        {red ? (
          // jester cap with three bells
          <>
            <path d="M55 150 C55 90 80 70 100 50 C105 90 115 100 125 105 C135 100 145 90 150 50 C170 70 195 90 195 150Z" />
            <circle cx="100" cy="48" r="9" />
            <circle cx="150" cy="48" r="9" />
            <circle cx="125" cy="100" r="8" />
          </>
        ) : (
          // top hat with a brass band
          <>
            <rect x="85" y="55" width="80" height="85" rx="6" />
            <rect x="55" y="138" width="140" height="16" rx="8" />
            <rect x="85" y="118" width="80" height="14" fill="var(--c-brass)" />
          </>
        )}
      </g>
      <g fill="#f4e8c8" stroke={main} strokeWidth="3">
        <circle cx="105" cy="205" r="12" />
        <circle cx="145" cy="205" r="12" />
      </g>
      <g fill={main}>
        <circle cx="107" cy="207" r="5" />
        <circle cx="143" cy="207" r="5" />
        <path d="M95 235 Q125 262 155 235" fill="none" stroke={main} strokeWidth="6" strokeLinecap="round" />
      </g>
      <text x="125" y="300" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="30" fill={main} letterSpacing="3">
        JOKER
      </text>
      <text x="38" y="58" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="34" fill={main}>
        ★
      </text>
    </g>
  );
}

/** Decorative SVG card face; the wrapper supplies the accessible name. */
function ClassicFace({ card }: { card: Card }) {
  const isJoker = card.suit === null;
  const red = card.suit === 'H' || card.suit === 'D';
  const color = red ? 'var(--c-red)' : 'var(--c-black)';
  const face = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <rect x="4" y="4" width={W - 8} height={H - 8} rx="18" fill="var(--c-surface)" stroke="var(--c-brass-dark)" strokeWidth="5" />
      <rect x="13" y="13" width={W - 26} height={H - 26} rx="12" fill="none" stroke="var(--c-brass)" strokeWidth="2.5" />
      {isJoker ? (
        <Joker id={card.id} />
      ) : (
        <>
          <Corner card={card} color={color} />
          <Corner card={card} color={color} flip />
          {face ? (
            <g>
              <rect x="62" y="78" width="126" height="194" rx="14" fill="none" stroke="var(--c-brass-dark)" strokeWidth="3" />
              <g fill="var(--c-brass)" opacity="0.85">
                <Gear cx={125} cy={175} r={52} teeth={12} hole={0.2} />
              </g>
              <g fill={color}>
                {card.rank !== 'J' && <Crown x={125} y={92} points={card.rank === 'K' ? 5 : 3} w={58} />}
                <text x="125" y="200" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="78">
                  {card.rank}
                </text>
                <Suit suit={card.suit as string} x={125} y={246} size={36} />
              </g>
            </g>
          ) : (
            <g fill={color}>
              {PIPS[card.rank].map(([px, py], i) => {
                const big = card.rank === 'A';
                const x = 78 + px * 94;
                const y = 78 + py * 194;
                return big ? (
                  <Suit key={i} suit={card.suit as string} x={125} y={175} size={92} />
                ) : (
                  <Suit key={i} suit={card.suit as string} x={x} y={y} size={36} flip={py > 0.5} />
                );
              })}
            </g>
          )}
        </>
      )}
    </svg>
  );
}

/** Draws the card in the style of the active mode. */
export function CardFace({ card }: { card: Card }) {
  const { modeId, level } = useCardStyle();
  return modeId === 'pokemon' ? <PokemonFace card={card} level={level} /> : <ClassicFace card={card} />;
}
