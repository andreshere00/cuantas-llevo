import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { Kind } from '@/lib/state';

const COLORS = ['#dbfe87', '#ffe381', '#ffffff', '#cec288', '#6f8695'];
const FROM = { copa: 18, birra: 50, chupito: 82 };

/** Confeti con las animaciones de tw-animate-css: una capa desplaza de lado y la otra sube y baja. */
export function Confetti({ type, onDone }: { type: Kind; onDone: () => void }) {
  const bits = useMemo(() => Array.from({ length: 40 }, (_, i) => ({
    x: (Math.random() - 0.5) * innerWidth * 1.1, y: -innerHeight * (0.35 + Math.random() * 0.45), turn: Math.random() * 900,
    ms: 1300 + Math.random() * 700, color: COLORS[i % 5], w: 6 + (i % 3) * 3, h: i % 4 ? 11 : 7,
  })), []);
  useEffect(() => { const t = setTimeout(onDone, 2050); return () => clearTimeout(t); }, []);
  return createPortal(
    <div aria-hidden="true" className="confetti pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {bits.map((b, i) => (
        <span key={i} className="absolute -bottom-4 animate-out ease-linear fill-mode-forwards" style={{ left: `${FROM[type]}%`, animationDuration: `${b.ms}ms`, '--tw-exit-translate-x': `${b.x}px` } as any}>
          <i className="block animate-out rounded-[2px] ease-out repeat-2 direction-alternate fill-mode-forwards" style={{ width: b.w, height: b.h, background: b.color, animationDuration: `${b.ms / 2}ms`, '--tw-exit-translate-y': `${b.y}px`, '--tw-exit-rotate': `${b.turn}deg` } as any} />
        </span>
      ))}
    </div>, document.body);
}
