import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

const TONES = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/20',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Whole numbers count up from 0 when they first appear (about 0.7s).
 * Text values such as "$287.5K" are shown as-is, and nothing animates
 * if the device is set to "reduce motion".
 */
function useCountUp(target, duration = 700) {
  const animatable = Number.isInteger(target);
  const [value, setValue] = useState(animatable ? 0 : target);
  const shown = useRef(0);

  useEffect(() => {
    if (!animatable) return undefined;
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }
    const from = shown.current;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next = Math.round(from + (target - from) * eased);
      shown.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, animatable, duration]);

  return animatable ? value : target;
}

/**
 * `hint`   small note shown next to the number (e.g. "10 total").
 * `danger` (optional) turns the number red and tints the card border,
 *          used to flag something that needs attention.
 */
export default function StatCard({ label, value, icon: Icon, tone = 'brand', hint, danger = false }) {
  const display = useCountUp(value);

  return (
    <div
      className={clsx(
        'card flex items-start justify-between gap-3 p-5',
        danger && 'border-rose-200 dark:border-rose-500/30'
      )}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-500 dark:text-slate-400" title={label}>
          {label}
        </p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <p
            className={clsx(
              'text-3xl font-semibold tabular-nums tracking-tight',
              danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
            )}
          >
            {display}
          </p>
          {hint && <p className="text-xs text-slate-400">{hint}</p>}
        </div>
      </div>
      {Icon && (
        <div className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset', TONES[tone])}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}