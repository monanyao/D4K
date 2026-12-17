import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react';
import { Gear } from './Gear';

type Props = {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  incLabel: string;
  decLabel: string;
  valueText: (n: number) => string;
  /** The value is fixed by a rule: keys, drag, wheel and keyboard do nothing. */
  locked?: boolean;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
// Ones wheel repeats 0–9 so rolling 9 → 0 keeps spinning in one direction (odometer carry).
const ONES = Array.from({ length: 60 }, (_, i) => i % 10);
const TENS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Wheel({ digits, index, dimZero }: { digits: number[]; index: number; dimZero?: boolean }) {
  return (
    <div className="wheel" aria-hidden="true">
      <div className="strip" style={{ transform: `translateY(calc(var(--cell) * ${1 - index}))` }}>
        {digits.map((d, i) => (
          <span key={i} className={dimZero && d === 0 ? 'zero' : undefined}>{d}</span>
        ))}
      </div>
      <div className="wheel-shade" />
    </div>
  );
}

/** Steampunk mechanical number reel: two brass digit drums. Drag/scroll, keyboard, and +/− buttons. */
export function NumberReel({ value, min, max, onChange, label, incLabel, decLabel, valueText, locked = false }: Props) {
  const drag = useRef<{ lastY: number; acc: number } | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);

  const set = (v: number) => {
    if (!locked) onChange(clamp(v, min, max));
  };

  const cellPx = () => (windowRef.current?.getBoundingClientRect().height ?? 180) / 3;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { lastY: e.clientY, acc: 0 };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.acc += d.lastY - e.clientY; // dragging up rolls the reel forward
    d.lastY = e.clientY;
    const cell = cellPx();
    const steps = Math.trunc(d.acc / (cell * 0.6));
    if (steps !== 0) {
      d.acc -= steps * cell * 0.6;
      set(value + steps);
    }
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onWheel = (e: WheelEvent) => {
    if (e.deltaY !== 0) set(value + (e.deltaY < 0 ? 1 : -1));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const map: Record<string, number | undefined> = {
      ArrowUp: value + 1, ArrowRight: value + 1, ArrowDown: value - 1, ArrowLeft: value - 1,
      PageUp: value + 10, PageDown: value - 10, Home: min, End: max,
    };
    const next = map[e.key];
    if (next !== undefined) {
      e.preventDefault();
      set(next);
    }
  };

  const kick = { transform: `rotate(${value * 24}deg)` } as CSSProperties;

  return (
    <div className={`dial${locked ? ' locked' : ''}`} role="group" aria-label={label}>
      <button type="button" className="key up" onClick={() => set(value - 1)} disabled={locked || value <= min} aria-label={decLabel}><span>−</span></button>
      <div className="reel-wrap">
        <div className="reel">
          <svg className="reel-gear g1" viewBox="0 0 100 100" aria-hidden="true" style={kick}>
            <g fill="var(--c-brass)" stroke="var(--c-brass-dark)" strokeWidth="3" style={{ ['--gear-hole' as string]: '#2a1a0e' }}>
              <Gear cx={50} cy={50} r={46} teeth={12} hole={0.3} />
            </g>
          </svg>
          <svg className="reel-gear g2" viewBox="0 0 100 100" aria-hidden="true" style={{ transform: `rotate(${-value * 24}deg)` }}>
            <g fill="var(--c-brass)" stroke="var(--c-brass-dark)" strokeWidth="3" style={{ ['--gear-hole' as string]: '#2a1a0e' }}>
              <Gear cx={50} cy={50} r={46} teeth={9} hole={0.3} />
            </g>
          </svg>
          <div
            ref={windowRef}
            className="windows"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-disabled={locked || undefined}
            aria-valuetext={valueText(value)}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onWheel={onWheel}
          >
            {max >= 10 && <Wheel digits={TENS} index={Math.floor(value / 10)} dimZero />}
            <Wheel digits={ONES} index={value} />
            <div className="pointer left" aria-hidden="true" />
            <div className="pointer right" aria-hidden="true" />
          </div>
          <div className="plate" aria-hidden="true">{label}</div>
        </div>
      </div>
      <button type="button" className="key down" onClick={() => set(value + 1)} disabled={locked || value >= max} aria-label={incLabel}><span>+</span></button>
    </div>
  );
}
