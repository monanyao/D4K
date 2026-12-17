/** Pure geometry for a fanned hand inside its own rectangle. Knows nothing about card content or modes. */
export const ASPECT = 5 / 7; // card width / height
const ROW_REVEAL = 0.3; // fraction of a card's height visible for every row but the last
const MIN_STEP = 24; // minimum visible width (px) of each overlapped card in a row
const CAPTION = 18; // strip above the hand for the popped card's name
const LIFT = 0.25; // how far (× card height) a picked card rises out of the hand
const POP_SCALE = 1.35; // how much a picked card grows

export type Place = { cx: number; cy: number; angle: number; z: number };
export type HandLayout = {
  cardW: number;
  cardH: number;
  places: Place[];
  /** Where card i sits when it is popped out of the hand (still inside the same rectangle). */
  pop: (i: number) => { cx: number; cy: number; scale: number };
  captionH: number;
  rows: number;
};

export function computeLayout(W: number, H: number, n: number): HandLayout {
  const captionH = H > 120 ? CAPTION : 0;
  const ah = Math.max(1, H - captionH);

  // Pick the row count that gives the largest cards while keeping every card's strip tappable.
  const headroom = LIFT + (POP_SCALE - 1) / 2; // extra height (× h) needed above the hand for a popped card
  let best = { rows: 1, h: 0 };
  for (let rows = 1; rows <= n; rows++) {
    const per = Math.ceil(n / rows);
    const fanned = rows === 1 && per > 1;
    const byHeight = ah / (1 + (rows - 1) * ROW_REVEAL + (fanned ? 0.26 : 0) + headroom);
    const wMax = (per > 1 ? W - (per - 1) * MIN_STEP : W) / (fanned ? 1.3 : 1);
    if (wMax < 20) continue;
    const h = Math.min(byHeight, wMax / ASPECT);
    if (h > best.h + 0.5) best = { rows, h };
  }
  if (best.h === 0) best = { rows: n, h: 28 };
  const { rows } = best;
  const cardH = best.h;
  const cardW = cardH * ASPECT;
  const per = Math.ceil(n / rows);
  const rowStep = cardH * ROW_REVEAL;
  const fannedRow = rows === 1 && per > 1;
  const totalH = cardH * (fannedRow ? 1.26 : 1) + (rows - 1) * rowStep;
  const top = H - totalH - 2; // hand sits at the bottom; headroom above is for popped cards

  const places: Place[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per);
    const inRow = Math.min(per, n - row * per);
    const col = i - row * per;
    const tilt = rows === 1 && inRow > 1 ? 1.3 : 1;
    const step = inRow > 1 ? Math.min(cardW * 0.6, (W - cardW * tilt) / (inRow - 1)) : 0;
    const rowW = cardW + (inRow - 1) * step;
    const left = (W - rowW) / 2;
    const cx = left + cardW / 2 + col * step;
    let cy = top + (fannedRow ? cardH * 0.1 : 0) + row * rowStep + cardH / 2;
    let angle = 0;
    if (fannedRow) {
      const mid = (inRow - 1) / 2;
      const t = (col - mid) / mid; // -1..1
      angle = t * Math.min(12, 2.6 * inRow);
      cy += t * t * cardH * 0.07;
    }
    places.push({ cx, cy, angle, z: row * 100 + col });
  }

  const scale = Math.max(1, Math.min(POP_SCALE, (W * 0.98) / cardW, (ah * 0.98) / cardH));
  const pop = (i: number) => {
    const p = places[i];
    const halfW = (cardW * scale) / 2;
    const halfH = (cardH * scale) / 2;
    const cx = Math.min(Math.max(p.cx, halfW), W - halfW);
    const cy = Math.min(p.cy, Math.max(p.cy - cardH * LIFT, captionH + halfH));
    return { cx, cy, scale };
  };
  return { cardW, cardH, places, pop, captionH, rows };
}
