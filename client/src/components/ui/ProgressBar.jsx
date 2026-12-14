import clsx from 'clsx';

export default function ProgressBar({ value = 0, className, showLabel = false, tone }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color =
    tone ||
    (pct >= 100 ? 'bg-emerald-500' : pct >= 60 ? 'bg-brand-500' : pct >= 30 ? 'bg-amber-500' : 'bg-slate-400');
  return (
    <div className={clsx('flex items-center gap-3', className)}>
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={clsx('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && (
        <span className="w-9 text-right text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">{pct}%</span>
      )}
    </div>
  );
}