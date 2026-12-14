import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Plus, CheckSquare, LayoutGrid, List, CalendarClock } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import DataTable from '../components/ui/DataTable';
import DataToolbar, { FilterSelect } from '../components/common/DataToolbar';
import Pagination from '../components/ui/Pagination';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import { EmptyState, ErrorState } from '../components/ui/States';
import KanbanBoard from '../components/tasks/KanbanBoard';
import TaskFormModal from '../components/tasks/TaskFormModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import useAsync from '../hooks/useAsync';
import useListQuery from '../hooks/useListQuery';
import { tasksApi, projectsApi, usersApi } from '../services';
import { TASK_STATUSES, PRIORITIES } from '../utils/constants';
import { formatDate, daysUntil } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/* ------------------------------------------------------------------ */
/* Helpers tampilan                                                    */
/* ------------------------------------------------------------------ */

const DUE_PILL = {
  overdue: 'bg-rose-50 font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
  soon: 'bg-amber-50 font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  normal: 'text-slate-600 dark:text-slate-300',
};

// Task yang sudah completed tidak pernah ditandai terlambat.
function dueState(task) {
  if (!task.due_date || task.status === 'completed') return 'normal';
  const d = daysUntil(task.due_date);
  if (d == null) return 'normal';
  if (d < 0) return 'overdue';
  if (d <= 3) return 'soon';
  return 'normal';
}

function dueHint(task) {
  if (!task.due_date || task.status === 'completed') return undefined;
  const d = daysUntil(task.due_date);
  if (d == null) return undefined;
  if (d < 0) return `${Math.abs(d)} days overdue`;
  if (d === 0) return 'Due today';
  return `${d} days left`;
}

// Versi singkat untuk ditampilkan di dalam pill (tampilan list).
function dueShort(task) {
  if (!task.due_date || task.status === 'completed') return null;
  const d = daysUntil(task.due_date);
  if (d == null) return null;
  if (d < 0) return `${Math.abs(d)}d late`;
  if (d === 0) return 'today';
  return `${d}d left`;
}

const VIEW_OPTIONS = [
  { value: 'board', label: 'Board', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
];

function ViewToggle({ view, onChange }) {
  return (
    <div
      role="group"
      aria-label="Task view"
      className="inline-flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
    >
      {VIEW_OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = view === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={active}
            aria-label={`${label} view`}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
              active
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5 dark:bg-slate-700 dark:text-white dark:ring-white/5'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// Scroll per kolom: hanya daftar kartu yang digulir, judul kolom tetap terlihat.
// Ditulis sebagai CSS biasa (bukan utility Tailwind) supaya scrollbar bisa dibuat tipis dan
// polos tanpa tombol panah. Warna thumb memakai abu semi-transparan, jadi cocok di mode gelap
// maupun terang tanpa perlu selector .dark.
// Target selector: wrapper > KanbanBoard > kolom > daftar kartu (child terakhir kolom).
const BOARD_SCROLL_CSS = `
@media (min-width: 768px) {
  .board-scroll > div > div > div:last-child {
    max-height: calc(100vh - 12rem);
    overflow-y: auto;
    padding-right: 0.25rem;
  }
}
.board-scroll > div > div > div:last-child::-webkit-scrollbar {
  width: 6px;
}
.board-scroll > div > div > div:last-child::-webkit-scrollbar-track {
  background: transparent;
}
.board-scroll > div > div > div:last-child::-webkit-scrollbar-button {
  display: none;
}
.board-scroll > div > div > div:last-child::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.35);
  border-radius: 9999px;
}
.board-scroll > div > div > div:last-child::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.6);
}
@supports not selector(::-webkit-scrollbar) {
  .board-scroll > div > div > div:last-child {
    scrollbar-width: thin;
    scrollbar-color: rgba(100, 116, 139, 0.45) transparent;
  }
}
`;

function BoardSkeleton() {
  const block = 'bg-slate-200/80 dark:bg-slate-800';
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
      {[3, 2, 3, 2].map((cards, c) => (
        <div
          key={c}
          className="animate-pulse rounded-2xl bg-slate-100/70 p-2.5 ring-1 ring-inset ring-slate-200/70 motion-reduce:animate-none dark:bg-slate-900/50 dark:ring-slate-800"
        >
          <div className="mb-3 flex items-center justify-between px-1.5 pt-1">
            <div className={`h-4 w-20 rounded ${block}`} />
            <div className={`h-5 w-8 rounded-full ${block}`} />
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: cards }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-700/70 dark:bg-slate-800/60"
              >
                <div className={`h-4 w-4/5 rounded ${block}`} />
                <div className={`mt-2 h-3 w-1/2 rounded ${block}`} />
                <div className="mt-4 flex items-center justify-between">
                  <div className={`h-5 w-16 rounded-full ${block}`} />
                  <div className={`h-6 w-6 rounded-full ${block}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

export default function Tasks() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canCreate = hasRole('admin', 'manager');
  const [params] = useSearchParams();
  const highlightId = params.get('highlight');

  const [view, setView] = useState('board');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);

  const q = useListQuery((p) => tasksApi.list(p), {
    initialFilters: { status: '', priority: '', project_id: '', assigned_to: '', overdue: '' },
    initialSort: { field: 'due_date', dir: 'asc' },
    defaultLimit: view === 'board' ? 200 : 20,
  });

  const projects = useAsync(() => projectsApi.list({ limit: 100 }), []);
  const users = useAsync(() => usersApi.list({ limit: 100 }), []);

  useEffect(() => {
    if (highlightId) setDetailId(highlightId);
  }, [highlightId]);

  const changeStatus = async (task, status) => {
    try {
      await tasksApi.update(task.id, { status });
      toast.success(`Moved to ${TASK_STATUSES.find((s) => s.value === status)?.label}`);
      q.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openEdit = (task) => {
    setDetailId(null);
    setEditing(task);
    setFormOpen(true);
  };

  const columns = [
    {
      key: 'name',
      header: 'Task',
      sortable: true,
      render: (r) => {
        const done = r.status === 'completed';
        return (
          <div className="min-w-0">
            <p
              className={clsx(
                'truncate font-medium',
                done
                  ? 'text-slate-400 line-through decoration-slate-300 dark:text-slate-500 dark:decoration-slate-600'
                  : 'text-slate-900 dark:text-slate-50'
              )}
            >
              {r.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{r.project_name}</p>
          </div>
        );
      },
    },
    {
      key: 'assignee_name',
      header: 'Assignee',
      render: (r) =>
        r.assignee_name ? (
          <span className="inline-flex items-center gap-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
            <Avatar name={r.assignee_name} size="xs" />
            {r.assignee_name}
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">Unassigned</span>
        ),
    },
    { key: 'priority', header: 'Priority', sortable: true, render: (r) => <Badge value={r.priority} dot /> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <Badge value={r.status} dot /> },
    {
      key: 'due_date',
      header: 'Due',
      sortable: true,
      render: (r) => {
        const state = dueState(r);
        const short = state !== 'normal' ? dueShort(r) : null;
        return (
          <span
            title={dueHint(r)}
            className={clsx(
              '-ml-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5',
              DUE_PILL[state]
            )}
          >
            {state !== 'normal' && <CalendarClock size={13} />}
            {formatDate(r.due_date)}
            {/* Sisa hari / keterlambatan langsung terbaca tanpa perlu hover */}
            {short && (
              <>
                <span aria-hidden="true" className="h-3 w-px bg-current opacity-30" />
                <span className="text-xs font-normal opacity-90">{short}</span>
              </>
            )}
          </span>
        );
      },
    },
    { key: 'progress', header: 'Progress', className: 'w-36', render: (r) => <ProgressBar value={r.progress} showLabel /> },
  ];

  const isEmpty = !q.loading && !q.error && q.rows.length === 0;
  const showBoardLoading = q.loading && view === 'board';
  const showBoardError = !q.loading && Boolean(q.error) && view === 'board';
  const showBoard = !q.loading && !q.error && q.rows.length > 0 && view === 'board';

  const emptyState = (
    <EmptyState
      icon={CheckSquare}
      title="No tasks found"
      description={q.hasFilters ? 'Try adjusting your filters.' : 'Create a task to get started.'}
      action={canCreate && !q.hasFilters && <Button onClick={() => setFormOpen(true)}><Plus size={16} /> New task</Button>}
    />
  );

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Track work across every project on a board or list."
        actions={
          <>
            <ViewToggle view={view} onChange={setView} />
            {canCreate && (
              <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
                <Plus size={16} /> New task
              </Button>
            )}
          </>
        }
      />

      {/* Filters. In list view the table sits in the same card; in board view the columns get the full page width.
          md:-mt-2 merapatkan kartu filter ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04] md:-mt-2">
        <DataToolbar
          bordered={view === 'list'}
          search={q.search}
          onSearch={q.setSearch}
          placeholder="Search tasks…"
          hasFilters={q.hasFilters}
          onClear={q.clearFilters}
        >
          <FilterSelect value={q.filters.status} onChange={(v) => q.setFilter('status', v)} options={TASK_STATUSES} placeholder="All statuses" />
          <FilterSelect value={q.filters.priority} onChange={(v) => q.setFilter('priority', v)} options={PRIORITIES} placeholder="All priorities" />
          <FilterSelect
            value={q.filters.project_id}
            onChange={(v) => q.setFilter('project_id', v)}
            options={(projects.data?.data || []).map((p) => ({ value: String(p.id), label: p.name }))}
            placeholder="All projects"
          />
          <FilterSelect
            value={q.filters.assigned_to}
            onChange={(v) => q.setFilter('assigned_to', v)}
            options={(users.data?.data || []).map((u) => ({ value: String(u.id), label: u.name }))}
            placeholder="Anyone"
          />
          <FilterSelect
            value={q.filters.overdue}
            onChange={(v) => q.setFilter('overdue', v)}
            options={[{ value: 'true', label: 'Overdue only' }]}
            placeholder="Due date"
          />
        </DataToolbar>

        {view === 'list' && (
          <>
            {/* Header kolom diseragamkan (tidak ada yang kapital sendiri seperti PROGRESS) */}
            <div className="[&_th]:whitespace-nowrap [&_th]:normal-case [&_th]:tracking-normal">
              <DataTable
                columns={columns}
                rows={q.rows}
                loading={q.loading}
                error={q.error}
                onRetry={q.reload}
                sort={q.sort}
                onSort={q.toggleSort}
                onRowClick={(r) => setDetailId(r.id)}
                highlightId={highlightId}
                empty={<div />}
              />
            </div>
            {isEmpty && emptyState}
            <Pagination meta={q.meta} onPageChange={q.setPage} />
          </>
        )}
      </Card>

      {view === 'board' && (
        <div className="mt-4">
          {showBoardLoading && <BoardSkeleton />}
          {showBoardError && (
            <Card>
              <ErrorState message={q.error.message} onRetry={q.reload} />
            </Card>
          )}
          {isEmpty && <Card>{emptyState}</Card>}
          {showBoard && (
            <div className="board-scroll">
              <style>{BOARD_SCROLL_CSS}</style>
              <KanbanBoard
                tasks={q.rows}
                onStatusChange={changeStatus}
                onTaskClick={(t) => setDetailId(t.id)}
              />
            </div>
          )}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editing}
        onSaved={() => q.reload()}
      />
      <TaskDetailModal
        open={Boolean(detailId)}
        taskId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
        onChanged={() => q.reload()}
      />
    </div>
  );
}