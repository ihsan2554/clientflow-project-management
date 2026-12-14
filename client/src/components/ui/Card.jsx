import clsx from 'clsx';

export function Card({ className, children, ...props }) {
  return (
    <div className={clsx('card', className)} {...props}>
      {children}
    </div>
  );
}

/**
 * `divider` (default true) keeps the thin line under the header, so existing
 * pages look the same. Pass `divider={false}` for the cleaner dashboard style.
 */
export function CardHeader({ title, description, action, divider = true, className }) {
  return (
    <div
      className={clsx(
        'flex items-start justify-between gap-4 px-6 pt-5',
        divider ? 'border-b border-slate-200/80 pb-4 dark:border-slate-800' : 'pb-0',
        className
      )}
    >
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={clsx('p-6', className)}>{children}</div>;
}