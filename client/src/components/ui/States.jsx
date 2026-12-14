import clsx from 'clsx';
import { Loader2, AlertTriangle, Inbox } from 'lucide-react';
import Button from './Button';

export function Spinner({ className, label = 'Loading…' }) {
  return (
    <div className={clsx('flex items-center justify-center gap-2 py-10 text-sm text-slate-500', className)}>
      <Loader2 size={18} className="animate-spin" />
      {label}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={clsx('animate-pulse rounded-md bg-slate-200 dark:bg-slate-800', className)} />;
}

export function TableSkeleton({ rows = 6, cols = 4 }) {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className={clsx('h-5', c === 0 ? 'w-1/3' : 'flex-1')} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * `className` / `itemClassName` are optional. Without them the skeleton looks exactly
 * as before, so pages that already use it (e.g. Team) are not affected.
 */
export function CardsSkeleton({ count = 4, className, itemClassName }) {
  return (
    <div className={className || 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={itemClassName || 'h-28'} />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 rounded-full bg-slate-100 p-3 text-slate-400 dark:bg-slate-800">
        <Icon size={24} />
      </div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-rose-100 p-3 text-rose-500 dark:bg-rose-950">
        <AlertTriangle size={22} />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}