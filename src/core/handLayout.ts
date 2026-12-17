/** Pure geometry for the fanned hand + focus area. Knows nothing about card content or modes. */
export const ASPECT = 5 / 7; // card width / height
const ROW_REVEAL = 0.3; // fraction of a card's height visible for every row but the last
const MIN_STEP = 26; // minimum visible width (px) of each overlapped card in a row
const CAPTION = 28; // room above the focused card for its name

export type Place = { cx: number; cy: number; angle: number; z: number };
export type HandLayout = {
  cardW: number;
  cardH: number;
  places: Place[];
  focus: { cx: number; cy: number; w: number; h: number };
  captionY: number;
  rows: number;
};

export function computeLayout(W: number, H: number, n: number): HandLayout {
  const wide = W > H * 1.5;
  const fa = wide ? { x: 0, y: 0, w: W * 0.4, h: H } : { x: 0, y: 0, w: W, h: H * 0.5 };
  const ha = wide ? { x: W * 0.4, y: 0, w: W * 0.6, h: H } : { x: 0, y: H * 0.5, w: W, h: H * 0.5 };

  const fh = Math.max(20, Math.min(fa.h - CAPTION - 6, (fa.w * 0.92) / ASPECT));
  const focus = { cx: fa.x + fa.w / 2, cy: fa.y + CAPTION + (fa.h - CAPTION) / 2, w: fh * ASPECT, h: fh };

  // Pick the row count that gives the largest cards while keeping every card's strip tappable.
  let best = { rows: 1, h: 0 };
  for (let rows = 1; rows <= n; rows++) {
    const per = Math.ceil(n / rows);
    const availH = rows === 1 ? ha.h * 0.78 : ha.h; // fanned row: leave room for tilt + arc
    const byHeight = availH / (1 + (rows - 1) * ROW_REVEAL);
    const tilt = rows === 1 && per > 1 ? 1.3 : 1; // fanned row: tilted end cards overhang by ~0.15w each side
    const wMax = (per > 1 ? ha.w - (per - 1) * MIN_STEP : ha.w) / tilt;
    if (wMax < 24) continue;
    const h = Math.min(byHeight, wMax / ASPECT);
    if (h > best.h + 0.5) best = { rows, h };
  }
  if (best.h === 0) best = { rows: n, h: 30 };
  const { rows } = best;
  const cardH = best.h;
  const cardW = cardH * ASPECT;
  const per = Math.ceil(n / rows);
  const rowStep = cardH * ROW_REVEAL;
  const totalH = cardH + (rows - 1) * rowStep;
  const top = ha.y + (ha.h - totalH) / 2;

  const places: Place[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per);
    const inRow = Math.min(per, n - row * per);
    const col = i - row * per;
    const tilt = rows === 1 && inRow > 1 ? 1.3 : 1;
    const step = inRow > 1 ? Math.min(cardW * 0.6, (ha.w - cardW * tilt) / (inRow - 1)) : 0;
    const rowW = cardW + (inRow - 1) * step;
    const left = ha.x + (ha.w - rowW) / 2;
    let cx = left + cardW / 2 + col * step;
    let cy = top + row * rowStep + cardH / 2;
    let angle = 0;
    if (rows === 1 && inRow > 1) {
      const mid = (inRow - 1) / 2;
      const t = (col - mid) / mid; // -1..1
      angle = t * Math.min(12, 2.6 * inRow);
      cy += t * t * cardH * 0.07;
      cx += 0;
    }
    places.push({ cx, cy, angle, z: row * 100 + col });
  }
  return { cardW, cardH, places, focus, captionY: fa.y + 2, rows };
}
