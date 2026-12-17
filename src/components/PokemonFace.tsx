import { useId } from 'react';
import type { Card } from '../core/types';
import { useI18n } from '../i18n';
import { levelStats, statAtLevel } from '../modes/pokemon/stats';
import { pokemonName, statLabels, totalLabel, TYPE_COLORS, typeName } from '../modes/pokemon/i18n';

const NAVY = '#1b2a6b';

/** Pokémon card: cream card with a yellow border, picture on a type-coloured radiant frame, type labels in their colour codes,
 *  six base stats and a shining level badge in the top-left corner (the level is the round number). */
export function PokemonFace({ card, level }: { card: Card; level: number }) {
  const { locale, fmt } = useI18n();
  const uid = useId().replace(/:/g, '');
  const types = (card.data?.types ?? []) as string[];
  const stats = levelStats(card, level); // the official stat formula at this level
  const prev = level > 1 ? levelStats(card, level - 1) : null; // growth is shown against the previous level
  const total = stats.reduce((a, b) => a + b, 0);
  const totalGain = prev ? total - prev.reduce((a, b) => a + b, 0) : 0;
  const tint = TYPE_COLORS[types[0]]?.bg ?? '#aaaa99';
  const labels = statLabels(locale);
  const name = pokemonName(card, locale);
  const pill = types.length > 1 ? 74 : 84;
  const gap = 8;
  const startX = 125 - (types.length * pill + (types.length - 1) * gap) / 2;
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const b = ((i + 0.5) / 14) * Math.PI * 2;
    return `M125 134 L${125 + Math.cos(a) * 150} ${134 + Math.sin(a) * 150} L${125 + Math.cos(b) * 150} ${134 + Math.sin(b) * 150}Z`;
  });
  return (
    <svg viewBox="0 0 250 350" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label={name} focusable="false">
      <defs>
        <linearGradient id={`${uid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe0" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
        <radialGradient id={`${uid}a`} cx="50%" cy="52%" r="62%">
          <stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor={tint} stopOpacity="0.55" /><stop offset="1" stopColor={tint} />
        </radialGradient>
        <radialGradient id={`${uid}l`} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fff7b0" /><stop offset="0.45" stopColor="#ffcb05" /><stop offset="1" stopColor="#c98a00" /></radialGradient>
        <clipPath id={`${uid}c`}><rect x="20" y="70" width="210" height="130" rx="10" /></clipPath>
      </defs>
      <rect x="4" y="4" width="242" height="342" rx="18" fill={`url(#${uid}p)`} stroke="#ffcb05" strokeWidth="6" />
      <rect x="11" y="11" width="228" height="328" rx="13" fill="none" stroke={NAVY} strokeWidth="3" />
      {/* name and total */}
      <text x="70" y="33" fontFamily="var(--font)" fontWeight="800" fontSize={name.length > 10 ? 16 : 20} fill={NAVY}>{name}</text>
      <text x="70" y="52" fontFamily="var(--font)" fontWeight="700" fontSize="12" fill="#333f80">{`${totalLabel(locale)} ${fmt(total)}`}</text>
      {totalGain > 0 && <text x="150" y="52" fontFamily="var(--font)" fontWeight="900" fontSize="12" fill="#0a8a3a" className="pk-gain">{`▲ +${fmt(totalGain)}`}</text>}
      {/* picture frame */}
      <rect x="20" y="70" width="210" height="130" rx="10" fill={`url(#${uid}a)`} stroke="#3b4cca" strokeWidth="2.5" />
      <g clipPath={`url(#${uid}c)`}>
        {rays.map((d, i) => <path key={i} d={d} fill="#fff" opacity="0.2" />)}
        {card.asset && <image href={card.asset} x="64" y="70" width="122" height="122" preserveAspectRatio="xMidYMid meet" />}
      </g>
      {/* type labels in their colour codes */}
      {types.map((tp, i) => {
        const c = TYPE_COLORS[tp] ?? TYPE_COLORS.Normal;
        const x = startX + i * (pill + gap);
        return (
          <g key={tp}>
            <rect x={x} y="207" width={pill} height="20" rx="10" fill={c.bg} stroke="#00000059" strokeWidth="1.5" />
            <text x={x + pill / 2} y="221" textAnchor="middle" fontFamily="var(--font)" fontWeight="800" fontSize="11" fill={c.fg}>{typeName(tp, locale).toUpperCase()}</text>
          </g>
        );
      })}
      {/* base stats */}
      {stats.map((v, i) => {
        const gain = prev ? v - prev[i] : 0;
        const ceil = statAtLevel(160, level, i === 0); // bars are scaled to a 160-base stat at this level
        const w = (x: number) => Math.max(0, Math.min(1, x / ceil)) * 122;
        const oldW = prev ? w(prev[i]) : w(v);
        const newW = Math.max(w(v), oldW + (gain > 0 ? 3 : 0));
        return (
          <g key={i} transform={`translate(0 ${240 + i * 16})`}>
            <text x="24" y="9" fontFamily="var(--font)" fontWeight="700" fontSize="10.5" fill={NAVY}>{labels[i]}</text>
            <text x="68" y="9" textAnchor="end" fontFamily="var(--font)" fontWeight="800" fontSize="10.5" fill={gain > 0 ? '#0a7a34' : NAVY}>{fmt(v)}</text>
            {gain > 0 && <text x="71" y="9" fontFamily="var(--font)" fontWeight="900" fontSize="8.5" fill="#0a8a3a" className="pk-gain">{`+${fmt(gain)}`}</text>}
            <rect x="104" y="1.5" width="124" height="8.5" rx="4.25" fill="#dfe6ff" stroke={NAVY} strokeWidth="1.2" />
            <rect x="105" y="2.5" width={Math.max(3, oldW)} height="6.5" rx="3.25" fill="#3b4cca" />
            {gain > 0 && <rect className="pk-grow" x={105 + Math.max(3, oldW)} y="2.5" width={Math.max(2, newW - oldW)} height="6.5" rx="3.25" fill="#2fd16a" stroke="#0a8a3a" strokeWidth="0.8" />}
          </g>
        );
      })}
      {/* shining level badge: the level is the round number */}
      <g className="pk-level" aria-label={`${level}`}>
        <g transform="translate(38 38)">
          <g className="pk-spin">
            {Array.from({ length: 8 }, (_, i) => <rect key={i} x="-2" y="-27" width="4" height="12" rx="2" fill="#fff3a0" transform={`rotate(${i * 45})`} />)}
          </g>
        </g>
        <circle cx="38" cy="38" r="21" fill={`url(#${uid}l)`} stroke={NAVY} strokeWidth="3" />
        <text x="38" y="28.5" textAnchor="middle" fontFamily="var(--font)" fontWeight="800" fontSize="8.5" fill={NAVY}>LV</text>
        <text x="38" y="47" textAnchor="middle" fontFamily="var(--font)" fontWeight="900" fontSize={level > 9 ? 17 : 21} fill={NAVY} stroke="#fff8" strokeWidth="0.6">{level}</text>
        <ellipse className="pk-gloss" cx="31" cy="27" rx="9" ry="4.5" fill="#fff" opacity="0.7" transform="rotate(-28 31 27)" />
      </g>
    </svg>
  );
}
