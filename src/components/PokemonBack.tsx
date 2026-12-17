/** Pokémon card back: blue field, yellow frame and a radiant bolt. Decorative only (no Poké Ball). */
export function PokemonBack() {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const b = ((i + 0.5) / 16) * Math.PI * 2;
    return `M125 175 L${125 + Math.cos(a) * 200} ${175 + Math.sin(a) * 200} L${125 + Math.cos(b) * 200} ${175 + Math.sin(b) * 200}Z`;
  });
  return (
    <svg viewBox="0 0 250 350" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <defs><clipPath id="pkb"><rect x="14" y="14" width="222" height="322" rx="12" /></clipPath></defs>
      <rect x="4" y="4" width="242" height="342" rx="18" fill="#2a47b8" stroke="#ffcb05" strokeWidth="6" />
      <g clipPath="url(#pkb)">
        <rect x="14" y="14" width="222" height="322" fill="#1b2a8a" />
        {rays.map((d, i) => <path key={i} d={d} fill="#3b5be0" opacity="0.55" />)}
      </g>
      <rect x="14" y="14" width="222" height="322" rx="12" fill="none" stroke="#1b2a6b" strokeWidth="3" />
      <circle cx="125" cy="175" r="62" fill="#ffcb05" stroke="#1b2a6b" strokeWidth="5" />
      <circle cx="125" cy="175" r="48" fill="#fff6cf" stroke="#1b2a6b" strokeWidth="3" />
      <path d="M135 130 L105 180 H124 L112 222 L146 165 H126 Z" fill="#ee1515" stroke="#1b2a6b" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
