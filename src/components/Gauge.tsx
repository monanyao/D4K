/** Decorative pressure gauge with a gently swinging needle (pure CSS animation). */
export function Gauge({ delay = 0 }: { delay?: number }) {
  const ticks = Array.from({ length: 9 }, (_, i) => -120 + i * 30);
  return (
    <svg className="gauge" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r="48" fill="#6b3a17" />
      <circle cx="50" cy="50" r="44" fill="#d9954f" />
      <circle cx="50" cy="50" r="38" fill="#e8dcc0" stroke="#3b2410" strokeWidth="3" />
      <path d="M 77 77 A 38 38 0 0 0 88 50" fill="none" stroke="#b3261e" strokeWidth="6" transform="translate(-6 -6) scale(0.96)" opacity="0" />
      {ticks.map((a) => (
        <line key={a} x1="50" y1="17" x2="50" y2={a % 60 === 0 ? 26 : 22} stroke="#3b2410" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
      ))}
      <line x1="50" y1="17" x2="50" y2="26" stroke="#b3261e" strokeWidth="3" strokeLinecap="round" transform="rotate(120 50 50)" />
      <g className="needle" style={{ animationDelay: `${delay}s` }}>
        <path d="M50 54 L47.5 52 L50 20 L52.5 52Z" fill="#2b1d12" />
      </g>
      <circle cx="50" cy="50" r="6" fill="#b87333" stroke="#3b2410" strokeWidth="2" />
    </svg>
  );
}
