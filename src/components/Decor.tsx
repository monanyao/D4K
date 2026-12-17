/** Small decorative icons for the Pokémon theme (generic shapes only). */
export function Bolt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M37 4 L12 36 H29 L23 60 L52 24 H34 Z" fill="#ffcb05" stroke="#1b2a6b" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d="M50 5 L62 38 L96 40 L69 61 L79 95 L50 75 L21 95 L31 61 L4 40 L38 38 Z" fill="currentColor" />
    </svg>
  );
}
