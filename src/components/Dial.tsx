import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useI18n } from '../i18n';

const DEG_PER_STEP = 5;
const HOLES = 10;

type Props = { value: number; min: number; max: number; onChange: (v: number) => void };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Rotary-telephone-style dial: relative-angle drag, keyboard, and +/− buttons. */
export function Dial({ value, min, max, onChange }: Props) {
  const { t, tn, fmt } = useI18n();
  const drag = useRef<{ last: number; acc: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const set = (v: number) => onChange(clamp(v, min, max));

  const angleOf = (e: PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { last: angleOf(e), acc: 0 };
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.acc += delta;
    const steps = Math.trunc(d.acc / DEG_PER_STEP);
    if (steps !== 0) {
      d.acc -= steps * DEG_PER_STEP;
      set(value + steps);
    }
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const map: Record<string, number | undefined> = {
      ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1,
      PageUp: value + 10, PageDown: value - 10, Home: min, End: max,
    };
    const next = map[e.key];
    if (next !== undefined) {
      e.preventDefault();
      set(next);
    }
  };

  const rotation = (value - min) * DEG_PER_STEP;

  return (
    <div className="dial" role="group" aria-label={t('dial.label')}>
      <button type="button" className="btn round" onClick={() => set(value - 1)} disabled={value <= min} aria-label={t('dial.dec')}>
        −
      </button>
      <div className="dial-wrap">
        <svg
          ref={svgRef}
          className="dial-svg"
          viewBox="0 0 200 200"
          role="slider"
          tabIndex={0}
          aria-label={t('dial.label')}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={tn('dial', value)}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <circle cx="100" cy="100" r="98" fill="var(--c-brass-dark)" />
          <circle cx="100" cy="100" r="92" fill="var(--c-brass)" />
          <g className="dial-ring" style={{ transform: `rotate(${rotation}deg)`, transformOrigin: '100px 100px' }}>
            <circle cx="100" cy="100" r="86" fill="#20505a" stroke="var(--c-brass-dark)" strokeWidth="3" />
            {Array.from({ length: HOLES }, (_, i) => {
              const a = ((i * 360) / HOLES - 90) * (Math.PI / 180);
              return <circle key={i} cx={100 + Math.cos(a) * 62} cy={100 + Math.sin(a) * 62} r="15" fill="var(--c-surface)" stroke="var(--c-brass-dark)" strokeWidth="3" />;
            })}
          </g>
          <circle cx="100" cy="100" r="38" fill="var(--c-surface)" stroke="var(--c-brass-dark)" strokeWidth="4" />
          <text x="100" y="100" textAnchor="middle" dominantBaseline="central" fontSize="44" fontWeight="700" fontFamily="Georgia, serif" fill="var(--c-ink)">
            {fmt(value)}
          </text>
          <path d="M100 4 L92 -6 L108 -6Z" transform="translate(0 14)" fill="var(--c-red)" stroke="var(--c-ink)" strokeWidth="2" />
        </svg>
      </div>
      <button type="button" className="btn round" onClick={() => set(value + 1)} disabled={value >= max} aria-label={t('dial.inc')}>
        +
      </button>
    </div>
  );
}
