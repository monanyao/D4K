/** Decorative brass gear centred on (cx, cy). */
export function Gear({ cx, cy, r, teeth = 12, hole = 0.35 }: { cx: number; cy: number; r: number; teeth?: number; hole?: number }) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const inner = r * 0.82;
    const q = step / 4;
    const p = (ang: number, rad: number) => `${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`;
    pts.push(p(a - q * 1.6, inner), p(a - q * 0.8, r), p(a + q * 0.8, r), p(a + q * 1.6, inner));
  }
  return (
    <g>
      <polygon points={pts.join(' ')} />
      <circle cx={cx} cy={cy} r={r * hole} fill="var(--gear-hole, #f4e8c8)" />
    </g>
  );
}
