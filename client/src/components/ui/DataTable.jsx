import clsx from 'clsx';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { TableSkeleton, ErrorState, EmptyState } from './States';

/**
 * columns: [{ key, header, sortable, className, render(row) }]
 */
export default function DataTable({
  columns,
  rows,
  loading,
  error,
  onRetry,
  sort,
  onSort,
  rowKey = 'id',
  onRowClick,
  empty,
  highlightId,
}) {
  if (loading) return <TableSkeleton cols={columns.length} />;
  if (error) return <ErrorState message={error.message} onRetry={onRetry} />;
  if (!rows?.length) {
    return empty || <EmptyState title="Nothing here yet" />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
            {columns.map((col) => (
              <th
                key={col.key}
                className={clsx('whitespace-nowrap px-5 py-3 font-medium', col.className)}
              >
                {col.sortable && onSort ? (
                  <button
                    onClick={() => onSort(col.sortKey || col.key)}
                    className="inline-flex items-center gap-1 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {col.header}
                    {sort?.field === (col.sortKey || col.key) ? (
                      sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                    ) : (
                      <ChevronsUpDown size={12} className="opacity-40" />
                    )}
                  </button>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row) => (
            <tr
              key={row[rowKey]}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={clsx(
                'transition-colors',
                onRowClick && 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50',
                String(row[rowKey]) === String(highlightId) && 'bg-brand-50 dark:bg-brand-950/40'
              )}
            >
              {columns.map((col) => (
                <td key={col.key} className={clsx('px-5 py-3 align-middle', col.cellClassName)}>
                  {col.render ? col.render(row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
