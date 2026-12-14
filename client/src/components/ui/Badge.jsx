import clsx from 'clsx';
import { BADGE_TONES } from '../../utils/constants';
import { titleCase } from '../../utils/format';

const TONES = {
  slate: {
    chip: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
  blue: {
    chip: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  emerald: {
    chip: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  amber: {
    chip: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  rose: {
    chip: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  violet: {
    chip: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
};

/**
 * `dot` (optional) adds a small coloured dot before the label.
 */
export default function Badge({ value, label, tone, size = 'sm', dot = false, className }) {
  const resolved = TONES[tone || BADGE_TONES[value] || 'slate'];
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        resolved.chip,
        className
      )}
    >
      {dot && <span className={clsx('h-1.5 w-1.5 rounded-full', resolved.dot)} aria-hidden />}
      {label || titleCase(value)}
    </span>
  );
}