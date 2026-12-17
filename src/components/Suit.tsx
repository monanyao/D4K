/** Suit glyphs drawn as shapes in a 100×100 box, so suits are distinguishable without colour. */
export function SuitShape({ suit }: { suit: string }) {
  switch (suit) {
    case 'H':
      return <path d="M50 92C8 62 0 36 18 20 33 8 47 16 50 30 53 16 67 8 82 20 100 36 92 62 50 92Z" />;
    case 'D':
      return <path d="M50 4 89 50 50 96 11 50Z" />;
    case 'S':
      return <path d="M50 6C20 40 4 54 21 72 33 84 46 77 48 68 47 82 42 90 34 95H66C58 90 53 82 52 68 54 77 67 84 79 72 96 54 80 40 50 6Z" />;
    default:
      return (
        <g>
          <circle cx="50" cy="29" r="21" />
          <circle cx="28" cy="62" r="21" />
          <circle cx="72" cy="62" r="21" />
          <path d="M50 50 38 95H62Z" />
        </g>
      );
  }
}

export function Suit({ suit, x, y, size, flip }: { suit: string; x: number; y: number; size: number; flip?: boolean }) {
  const s = size / 100;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) ${flip ? `rotate(180 ${size / 2} ${size / 2})` : ''} scale(${s})`}>
      <SuitShape suit={suit} />
    </g>
  );
}
