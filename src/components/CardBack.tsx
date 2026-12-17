import { useCardStyle } from './cardContext';
import { Gear } from './Gear';
import { PokemonBack } from './PokemonBack';

/** Steampunk card back: teal field, brass frame and gear. Decorative only. */
function ClassicBack() {
  return (
    <svg viewBox="0 0 250 350" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <rect x="4" y="4" width="242" height="342" rx="18" fill="#164f58" stroke="var(--c-brass-dark)" strokeWidth="5" />
      <rect x="16" y="16" width="218" height="318" rx="12" fill="none" stroke="var(--c-brass)" strokeWidth="3" />
      <g fill="var(--c-brass)" style={{ ['--gear-hole' as string]: '#164f58' }}>
        <Gear cx={125} cy={175} r={78} teeth={14} hole={0.5} />
      </g>
      <g fill="#7a1f5c" style={{ ['--gear-hole' as string]: 'var(--c-brass)' }}>
        <Gear cx={125} cy={175} r={30} teeth={8} hole={0.35} />
      </g>
      <g fill="var(--c-brass)">
        <circle cx="40" cy="40" r="7" /><circle cx="210" cy="40" r="7" />
        <circle cx="40" cy="310" r="7" /><circle cx="210" cy="310" r="7" />
      </g>
    </svg>
  );
}

export function CardBack() {
  return useCardStyle().modeId === 'pokemon' ? <PokemonBack /> : <ClassicBack />;
}
