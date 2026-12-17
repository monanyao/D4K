/** Pure geometry for a hand held along a screen edge, inside its own rectangle. Knows nothing about card content or modes. */
export const ASPECT = 5 / 7; // card width / height
const COL_SHIFT = 0.65; // how far (× the visible half-length) each extra column sticks out beyond the previous one
const MIN_STEP = 18; // minimum visible thickness (px) of each overlapped card in a column
const MAX_LEN = 230; // longest a card is drawn (px)
const CAPTION = 18; // strip above the hand for the popped card's name
const POP_SCALE = 1.05; // a picked card grows slightly

export type Side = 'left' | 'right';
export type Place = { cx: number; cy: number; angle: number; z: number };
export type HandLayout = {
  cardW: number; // card thickness on screen (unrotated width)
  cardH: number; // card length on screen (it is turned 90° toward the table centre)
  places: Place[];
  /** Where card i sits when picked: slid toward the centre so the whole card shows, inside the same rectangle. */
  pop: (i: number) => { cx: number; cy: number; scale: number; angle: number };
  captionH: number;
  cols: number;
};

/**
 * Hand held at a screen edge: cards are turned 90° (tops point at the table centre), stacked top-to-bottom,
 * and only their inner half is shown — the rest is tucked past the rectangle's edge (clip the container).
 * A picked card slides toward the centre until it is fully visible.
 */
export function computeLayout(W: number, H: number, n: number, side: Side = 'left'): HandLayout {
  const captionH = H > 120 ? CAPTION : 0;
  const ah = Math.max(1, H - captionH);
  const dir = side === 'left' ? 1 : -1;
  const angle = side === 'left' ? 90 : -90;
  const edge = side === 'left' ? 0 : W;

  let best = { cols: n, h: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const per = Math.ceil(n / cols);
    const byH = (ah - (per - 1) * MIN_STEP) / ASPECT;
    const byPop = W / POP_SCALE; // the picked card must fit fully
    const byTip = (2 * W) / (1 + (cols - 1) * COL_SHIFT); // visible halves of all columns must fit
    const h = Math.min(byH, byPop, byTip, MAX_LEN);
    if (h > best.h + 0.5) best = { cols, h };
  }
  if (best.h <= 0) best = { cols: n, h: Math.max(1, Math.min(ah / ASPECT, W / POP_SCALE, (2 * W) / (1 + (n - 1) * COL_SHIFT))) };
  const { cols } = best;
  const cardH = best.h;
  const cardW = cardH * ASPECT;
  const per = Math.ceil(n / cols);
  const colShift = (cardH / 2) * COL_SHIFT;

  const places: Place[] = [];
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / per);
    const r = i - col * per;
    const inCol = Math.min(per, n - col * per);
    const step = inCol > 1 ? Math.min(cardW * 0.6, (ah - cardW) / (inCol - 1)) : 0;
    const colH = cardW + (inCol - 1) * step;
    const top = captionH + (ah - colH) / 2;
    const z = (cols - col) * 1000 + (side === 'left' ? r : n - r);
    places.push({ cx: edge + dir * col * colShift, cy: top + cardW / 2 + r * step, angle, z });
  }

  const pop = (i: number) => {
    const p = places[i];
    const halfL = (cardH * POP_SCALE) / 2;
    const halfT = (cardW * POP_SCALE) / 2;
    const cx = Math.min(Math.max(edge + dir * halfL, halfL), W - halfL);
    const cy = Math.min(Math.max(p.cy, captionH + halfT), H - halfT);
    return { cx, cy, scale: POP_SCALE, angle };
  };
  return { cardW, cardH, places, pop, captionH, cols };
}
