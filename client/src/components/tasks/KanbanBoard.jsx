import { useState } from 'react';
import clsx from 'clsx';
import { Calendar, GripVertical } from 'lucide-react';
import Badge from '../ui/Badge';
import Avatar from '../ui/Avatar';
import ProgressBar from '../ui/ProgressBar';
import { TASK_STATUSES } from '../../utils/constants';
import { formatDate, daysUntil } from '../../utils/format';

const COLUMN_TONE = {
  todo: 'border-t-slate-400',
  in_progress: 'border-t-blue-500',
  review: 'border-t-violet-500',
  completed: 'border-t-emerald-500',
};

export default function KanbanBoard({ tasks = [], onStatusChange, onTaskClick, canDrag = true }) {
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);

  const grouped = TASK_STATUSES.reduce((acc, s) => {
    acc[s.value] = tasks.filter((t) => t.status === s.value);
    return acc;
  }, {});

  const handleDrop = (status) => {
    setOverCol(null);
    const task = tasks.find((t) => String(t.id) === String(dragId));
    setDragId(null);
    if (task && task.status !== status) onStatusChange(task, status);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((col) => (
        <div
          key={col.value}
          onDragOver={(e) => {
            if (!canDrag) return;
            e.preventDefault();
            setOverCol(col.value);
          }}
          onDragLeave={() => setOverCol(null)}
          onDrop={() => canDrag && handleDrop(col.value)}
          className={clsx(
            'flex min-h-[120px] flex-col rounded-xl border border-t-2 bg-slate-50/60 p-3 transition-colors dark:bg-slate-900/40',
            COLUMN_TONE[col.value],
            overCol === col.value && 'bg-brand-50 dark:bg-brand-950/30'
          )}
        >
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{col.label}</span>
            <span className="rounded-full bg-slate-200 px-2 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {grouped[col.value].length}
            </span>
          </div>

          <div className="flex-1 space-y-2">
            {grouped[col.value].length === 0 && (
              <p className="px-1 py-4 text-center text-xs text-slate-400">No tasks</p>
            )}
            {grouped[col.value].map((task) => {
              const dLeft = daysUntil(task.due_date);
              const overdue = task.status !== 'completed' && dLeft != null && dLeft < 0;
              return (
                <div
                  key={task.id}
                  draggable={canDrag}
                  onDragStart={() => setDragId(task.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onTaskClick?.(task)}
                  className={clsx(
                    'group cursor-pointer rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800',
                    dragId === task.id && 'opacity-50'
                  )}
                >
                  <div className="flex items-start gap-1">
                    {canDrag && (
                      <GripVertical size={14} className="mt-0.5 shrink-0 text-slate-300 group-hover:text-slate-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-800 dark:text-slate-100">{task.name}</p>
                      {task.project_name && (
                        <p className="truncate text-xs text-slate-400">{task.project_name}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge value={task.priority} />
                        {task.due_date && (
                          <span className={clsx('inline-flex items-center gap-1 text-xs', overdue ? 'text-rose-500' : 'text-slate-400')}>
                            <Calendar size={11} />
                            {formatDate(task.due_date, 'MMM d')}
                          </span>
                        )}
                      </div>
                      {task.progress > 0 && task.status !== 'completed' && (
                        <ProgressBar value={task.progress} className="mt-2" />
                      )}
                      {task.assignee_name && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                          <Avatar name={task.assignee_name} size="xs" />
                          {task.assignee_name}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
