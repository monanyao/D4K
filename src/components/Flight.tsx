import { useLayoutEffect, useMemo, useRef } from 'react';
import { CardBack } from './CardBack';

const MAX_VISUAL = 12;

type Props = {
  from: DOMRect;
  to: DOMRect;
  count: number;
  /** Called as each flying card lands, with how many real cards it stands for. */
  onLand: (weight: number) => void;
  onDone: () => void;
};

/** Cards leave random spots of the deck pile and fly (face down, along a slightly random arc) to the player. */
export function Flight({ from, to, count, onLand, onDone }: Props) {
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  const visual = Math.min(count, MAX_VISUAL);
  const plan = useMemo(() => {
    const base = Math.floor(count / visual);
    const rem = count % visual;
    return Array.from({ length: visual }, (_, k) => ({
      weight: base + (k < rem ? 1 : 0),
      jx: (Math.random() - 0.5) * from.width * 0.7,
      jy: (Math.random() - 0.5) * from.height * 0.5,
      jr: (Math.random() - 0.5) * 24,
      arcX: (Math.random() - 0.5) * 70,
      arcY: -(20 + Math.random() * 50),
      rot: (Math.random() - 0.5) * 140,
    }));
  }, [count, visual, from.width, from.height]);

  useLayoutEffect(() => {
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const stagger = Math.min(110, 650 / visual);
    const anims: Animation[] = [];
    plan.forEach((p, k) => {
      const el = refs.current[k];
      if (!el) return;
      const a = el.animate(
        [
          { transform: `translate(${p.jx}px, ${p.jy}px) rotate(${p.jr}deg) scale(1)`, opacity: 1, offset: 0 },
          { transform: `translate(${dx * 0.45 + p.arcX}px, ${dy * 0.45 + p.arcY}px) rotate(${p.rot}deg) scale(1.1)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${Math.min(1, to.width / from.width) * 0.8})`, opacity: 0.2, offset: 1 },
        ],
        { duration: 650, delay: k * stagger, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)', fill: 'both' },
      );
      a.finished.then(() => onLand(p.weight)).catch(() => undefined);
      anims.push(a);
    });
    let live = true;
    Promise.all(anims.map((a) => a.finished)).then(() => live && onDone(), () => undefined);
    return () => {
      live = false;
      anims.forEach((a) => a.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flights" aria-hidden="true">
      {plan.map((_, k) => (
        <div
          key={k}
          ref={(el) => {
            refs.current[k] = el;
          }}
          className="flying"
          style={{ left: from.left + from.width / 2 - from.width / 2, top: from.top, width: from.width, height: from.height, opacity: 0 }}
        >
          <CardBack />
        </div>
      ))}
    </div>
  );
}
