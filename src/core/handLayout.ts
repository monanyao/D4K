/** Pure geometry for a vertical hand along a screen edge, inside its own rectangle. Knows nothing about card content or modes. */
export const ASPECT = 5 / 7; // card width / height
const COL_REVEAL = 0.3; // fraction of a card's width visible for every column but the last
const MIN_STEP = 22; // minimum visible height (px) of each overlapped card in a column
const CAPTION = 18; // strip above the hand for the popped card's name
const LIFT = 0.25; // how far (× card width) a picked card slides out toward the table centre
const POP_SCALE = 1.35; // how much a picked card grows

export type Side = 'left' | 'right';
export type Place = { cx: number; cy: number; angle: number; z: number };
export type HandLayout = {
  cardW: number;
  cardH: number;
  places: Place[];
  /** Where card i sits when it is popped out of the hand (still inside the same rectangle). */
  pop: (i: number) => { cx: number; cy: number; scale: number };
  captionH: number;
  cols: number;
};

/** Cards overlap top-to-bottom in columns hugging the player's screen edge; a picked card slides toward the centre. */
export function computeLayout(W: number, H: number, n: number, side: Side = 'left'): HandLayout {
  const captionH = H > 120 ? CAPTION : 0;
  const ah = Math.max(1, H - captionH);
  const dir = side === 'left' ? 1 : -1;
  const headroom = LIFT + (POP_SCALE - 1) / 2; // extra width (× w) needed toward the centre for a popped card

  let best = { cols: n, h: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const per = Math.ceil(n / cols);
    const byH = ah - (per - 1) * MIN_STEP;
    const byW = (W / (1 + (cols - 1) * COL_REVEAL + headroom)) / ASPECT;
    const h = Math.min(byH, byW);
    if (h > best.h + 0.5) best = { cols, h };
  }
  if (best.h <= 0) best = { cols: n, h: Math.max(1, Math.min(ah, (W / (1 + (n - 1) * COL_REVEAL + headroom)) / ASPECT)) };
  const { cols } = best;
  const cardH = best.h;
  const cardW = cardH * ASPECT;
  const per = Math.ceil(n / cols);
  const colStep = cardW * COL_REVEAL;
  const blockW = cardW + (cols - 1) * colStep;
  const left = side === 'left' ? 0 : W - blockW;

  const places: Place[] = [];
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / per);
    const r = i - col * per;
    const inCol = Math.min(per, n - col * per);
    const step = inCol > 1 ? Math.min(cardH * 0.6, (ah - cardH) / (inCol - 1)) : 0;
    const colH = cardH + (inCol - 1) * step;
    const top = captionH + (ah - colH) / 2;
    places.push({ cx: left + cardW / 2 + col * colStep, cy: top + cardH / 2 + r * step, angle: 0, z: col * 100 + r });
  }

  const scale = Math.max(1, Math.min(POP_SCALE, (W * 0.98) / cardW, (ah * 0.98) / cardH));
  const pop = (i: number) => {
    const p = places[i];
    const halfW = (cardW * scale) / 2;
    const halfH = (cardH * scale) / 2;
    const cx = Math.min(Math.max(p.cx + dir * cardW * LIFT, halfW), W - halfW);
    const cy = Math.min(Math.max(p.cy, captionH + halfH), H - halfH);
    return { cx, cy, scale };
  };
  return { cardW, cardH, places, pop, captionH, cols };
}
