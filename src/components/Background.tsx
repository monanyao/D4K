import { useCardStyle } from './cardContext';
import { Star } from './Decor';
import { Gear } from './Gear';

function Cog({ className, teeth = 14, spokes = 6 }: { className: string; teeth?: number; spokes?: number }) {
  return (
    <svg className={`cog ${className}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g fill="currentColor" style={{ ['--gear-hole' as string]: 'transparent' }}>
        <Gear cx={50} cy={50} r={48} teeth={teeth} hole={0.0} />
      </g>
      <circle cx="50" cy="50" r="31" fill="none" stroke="#0b1118" strokeWidth="7" opacity="0.55" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.18" />
      {Array.from({ length: spokes }, (_, i) => (
        <rect key={i} x="47" y="18" width="6" height="64" rx="3" fill="#0b1118" opacity="0.5" transform={`rotate(${(i * 180) / spokes} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="11" fill="#0b1118" opacity="0.6" />
      <circle cx="50" cy="50" r="6" fill="currentColor" />
    </svg>
  );
}

function Vent({ side }: { side: 'l' | 'r' }) {
  return (
    <div className={`vent ${side}`}>
      <div className="nozzle" />
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className="puff" style={{ ['--i' as string]: i }} />
      ))}
    </div>
  );
}

/** Decorative steampunk backdrop: riveted iron plate, copper pipes, turning cogs, venting steam. */
export function Background() {
  if (useCardStyle().modeId === 'pokemon') return <PokemonBackground />;
  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-rivets" />
      <Cog className="c1" teeth={16} />
      <Cog className="c2" teeth={10} spokes={5} />
      <Cog className="c3" teeth={14} />
      <Cog className="c4" teeth={9} spokes={4} />
      <Cog className="c5" teeth={12} />
      <div className="pipe top" />
      <div className="pipe bottom" />
      <div className="pipe left" />
      <div className="pipe right" />
      <i className="joint tl" /><i className="joint tr" /><i className="joint bl" /><i className="joint br" />
      <Vent side="l" />
      <Vent side="r" />
    </div>
  );
}

const ORBS = ['#ff4422', '#3399ff', '#ffcc33', '#77cc55', '#ff5599', '#7766ee', '#66ccff', '#ee99ee'];

/** Pokémon backdrop: a slowly turning sunburst, drifting type-coloured bubbles and twinkling stars. */
function PokemonBackground() {
  return (
    <div className="bg pk-bg" aria-hidden="true">
      <div className="pk-sunburst" />
      {ORBS.map((c, i) => (
        <i key={c} className="pk-orb" style={{ ['--c' as string]: c, ['--i' as string]: i }} />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <Star key={i} className="pk-star" />
      ))}
      <div className="pk-frame-line" />
    </div>
  );
}
