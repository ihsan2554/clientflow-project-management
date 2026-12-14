import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Plus, FolderKanban, LayoutGrid, List, CalendarClock } from 'lucide-react';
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
import ProjectFormModal from '../components/projects/ProjectFormModal';
import useAsync from '../hooks/useAsync';
import useListQuery from '../hooks/useListQuery';
import { projectsApi, clientsApi } from '../services';
import { PROJECT_STATUSES, PRIORITIES } from '../utils/constants';
import { formatCurrency, formatDate, daysUntil } from '../utils/format';
import { useAuth } from '../context/AuthContext';

/* ------------------------------------------------------------------ */
/* Helpers tampilan                                                    */
/* ------------------------------------------------------------------ */

// Tile inisial klien. Sengaja tanpa merah/kuning supaya tidak tertukar
// dengan warna status (overdue / hampir jatuh tempo).
const CLIENT_TILES = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
];

// Status yang dianggap selesai -> deadline tidak diberi tanda "terlambat".
// Sesuaikan dengan nilai di PROJECT_STATUSES kalau berbeda.
const CLOSED_STATUSES = ['completed', 'cancelled'];

// Warna teks deadline per kondisi (dipakai di tabel dan sebagai dasar chip kartu).
const DUE_COLOR = {
  overdue: 'text-rose-600 dark:text-rose-400',
  soon: 'text-amber-600 dark:text-amber-400',
  normal: 'text-slate-500 dark:text-slate-400',
};

const DUE_TEXT = {
  overdue: 'font-medium text-rose-600 dark:text-rose-400',
  soon: 'font-medium text-amber-600 dark:text-amber-400',
  normal: 'text-slate-500 dark:text-slate-400',
};

// Chip deadline di kartu. Hanya "overdue" dan "soon" yang diberi latar,
// yang normal dibiarkan polos supaya mata langsung tertuju ke yang mendesak.
const DUE_CHIP = {
  overdue:
    'rounded-md bg-rose-50 px-2 py-1 font-medium text-rose-600 ring-1 ring-inset ring-rose-200/70 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20',
  soon:
    'rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-700 ring-1 ring-inset ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20',
  normal: 'text-slate-500 dark:text-slate-400',
};

function dueState(project) {
  if (!project.deadline || CLOSED_STATUSES.includes(project.status)) return 'normal';
  const left = daysUntil(project.deadline);
  if (left == null) return 'normal';
  if (left < 0) return 'overdue';
  if (left <= 7) return 'soon';
  return 'normal';
}

function dueHint(project) {
  if (!project.deadline || CLOSED_STATUSES.includes(project.status)) return undefined;
  const left = daysUntil(project.deadline);
  if (left == null) return undefined;
  if (left < 0) return `${Math.abs(left)} days overdue`;
  if (left === 0) return 'Due today';
  return `${left} days left`;
}

// Teks deadline di kartu. "Overdue" ditulis dengan kata (bukan hanya warna) supaya jelas.
function dueLabel(project) {
  if (!project.deadline) return 'No deadline';
  const date = formatDate(project.deadline, 'MMM d');
  return dueState(project) === 'overdue' ? `Overdue · ${date}` : `Due ${date}`;
}

function ClientTile({ name = '', size = 'md' }) {
  const label = name.trim() || '?';
  const hash = [...label].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const dims = size === 'sm' ? 'h-8 w-8 rounded-lg text-xs' : 'h-10 w-10 rounded-xl text-sm';
  return (
    <span
      aria-hidden="true"
      className={clsx('flex shrink-0 items-center justify-center font-semibold', dims, CLIENT_TILES[hash % CLIENT_TILES.length])}
    >
      {label.charAt(0).toUpperCase()}
    </span>
  );
}

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'table', label: 'Table', icon: List },
];

function ViewToggle({ view, onChange }) {
  return (
    <div
      role="group"
      aria-label="Project view"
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

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

export default function Projects() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canCreate = hasRole('admin', 'manager');
  const [view, setView] = useState('grid');
  const [formOpen, setFormOpen] = useState(false);

  const q = useListQuery((params) => projectsApi.list(params), {
    initialFilters: { status: '', priority: '', client_id: '' },
    initialSort: { field: 'created_at', dir: 'desc' },
  });
  const clients = useAsync(() => clientsApi.list({ limit: 100, sort: 'company_name', dir: 'asc' }), []);

  const columns = [
    {
      key: 'name',
      header: 'Project',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-3">
          <ClientTile name={r.client_name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-50">{r.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{r.client_name}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'manager_name',
      header: 'Manager',
      render: (r) =>
        r.manager_name ? (
          <span className="inline-flex items-center gap-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
            <Avatar name={r.manager_name} size="xs" />
            {r.manager_name}
          </span>
        ) : (
          '—'
        ),
    },
    { key: 'priority', header: 'Priority', sortable: true, render: (r) => <Badge value={r.priority} dot /> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <Badge value={r.status} dot /> },
    {
      key: 'progress',
      header: 'Progress',
      sortable: true,
      className: 'w-40',
      render: (r) => <ProgressBar value={r.progress} showLabel />,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      sortable: true,
      render: (r) => {
        const state = dueState(r);
        const hint = dueHint(r);
        return (
          <div title={hint} className="whitespace-nowrap">
            <p className={DUE_TEXT[state]}>{formatDate(r.deadline)}</p>
            {/* Keterangan sisa hari hanya muncul untuk yang overdue / hampir jatuh tempo */}
            {state !== 'normal' && hint && <p className={clsx('text-xs', DUE_COLOR[state])}>{hint}</p>}
          </div>
        );
      },
    },
    {
      key: 'budget',
      header: 'Budget',
      sortable: true,
      render: (r) => (
        <span className="whitespace-nowrap font-medium tabular-nums text-slate-700 dark:text-slate-200">
          {formatCurrency(r.budget, { compact: true })}
        </span>
      ),
    },
  ];

  const emptyState = <ProjectsEmpty q={q} canCreate={canCreate} onCreate={() => setFormOpen(true)} />;

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Every engagement, its progress, budget and deadline."
        actions={
          <>
            <ViewToggle view={view} onChange={setView} />
            {canCreate && (
              <Button onClick={() => setFormOpen(true)}>
                <Plus size={16} /> New project
              </Button>
            )}
          </>
        }
      />

      {/* Filter. Di tampilan tabel, tabel ada di kartu yang sama; di grid, kartu proyek memakai lebar penuh halaman.
          md:-mt-2 merapatkan kartu filter ke header; hapus kalau mau jarak standar seperti halaman lain.
          Class [&_th]:* menyeragamkan header kolom tabel (tidak ada yang kapital sendiri). */}
      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04] md:-mt-2 [&_th]:whitespace-nowrap [&_th]:normal-case [&_th]:tracking-normal">
        <DataToolbar
          bordered={view === 'table'}
          search={q.search}
          onSearch={q.setSearch}
          placeholder="Search projects or clients…"
          hasFilters={q.hasFilters}
          onClear={q.clearFilters}
        >
          <FilterSelect value={q.filters.status} onChange={(v) => q.setFilter('status', v)} options={PROJECT_STATUSES} placeholder="All statuses" />
          <FilterSelect value={q.filters.priority} onChange={(v) => q.setFilter('priority', v)} options={PRIORITIES} placeholder="All priorities" />
          <FilterSelect
            value={q.filters.client_id}
            onChange={(v) => q.setFilter('client_id', v)}
            options={(clients.data?.data || []).map((c) => ({ value: String(c.id), label: c.company_name }))}
            placeholder="All clients"
          />
        </DataToolbar>

        {view === 'table' && (
          <>
            <DataTable
              columns={columns}
              rows={q.rows}
              loading={q.loading}
              error={q.error}
              onRetry={q.reload}
              sort={q.sort}
              onSort={q.toggleSort}
              onRowClick={(r) => navigate(`/projects/${r.id}`)}
              empty={emptyState}
            />
            <Pagination meta={q.meta} onPageChange={q.setPage} />
          </>
        )}
      </Card>

      {view === 'grid' && (
        <div className="mt-4">
          {q.loading && q.rows.length === 0 && <GridSkeleton />}
          {!q.loading && q.error && (
            <Card>
              <ErrorState message={q.error.message} onRetry={q.reload} />
            </Card>
          )}
          {!q.loading && !q.error && q.rows.length === 0 && <Card>{emptyState}</Card>}
          {q.rows.length > 0 && (
            <div
              aria-busy={q.loading}
              className={clsx(
                'grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3',
                q.loading && 'opacity-60'
              )}
            >
              {q.rows.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          )}
          {q.meta?.total > 0 && (
            <div className="card mt-4 [&>div]:border-t-0">
              <Pagination meta={q.meta} onPageChange={q.setPage} />
            </div>
          )}
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => q.reload()} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kartu proyek (grid view)                                            */
/* ------------------------------------------------------------------ */

function ProjectCard({ project: p }) {
  const state = dueState(p);
  const pct = Math.round(Number(p.progress) || 0);
  const manager = p.manager_name || 'Unassigned';

  return (
    <Link
      to={`/projects/${p.id}`}
      className="card group flex flex-col p-5 shadow-sm shadow-slate-900/[0.04] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-slate-900/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-brand-500/40 dark:hover:shadow-black/30"
    >
      {/* Klien + prioritas */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <ClientTile name={p.client_name} size="sm" />
          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400" title={p.client_name}>
            {p.client_name}
          </p>
        </div>
        <Badge value={p.priority} dot />
      </div>

      {/* Judul satu baris (nama lengkap ada di tooltip) supaya semua kartu punya ritme yang sama, tanpa ruang kosong */}
      <h3
        className="mt-4 truncate text-base font-semibold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-brand-700 dark:text-slate-50 dark:group-hover:text-brand-300"
        title={p.name}
      >
        {p.name}
      </h3>

      {/* Progress */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Progress</span>
          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{pct}%</span>
        </div>
        <ProgressBar value={pct} />
      </div>

      {/* Status + deadline. Overdue / hampir jatuh tempo tampil sebagai chip berwarna. */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <Badge value={p.status} dot />
        <span
          title={dueHint(p)}
          className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap text-xs', DUE_CHIP[state])}
        >
          <CalendarClock size={13} />
          {dueLabel(p)}
        </span>
      </div>

      {/* Manager + budget */}
      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Avatar name={manager} size="xs" />
            <span className={clsx('truncate', !p.manager_name && 'text-slate-400 dark:text-slate-500')}>{manager}</span>
          </div>
          <span
            title="Budget"
            className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-50"
          >
            {formatCurrency(p.budget, { compact: true })}
          </span>
        </div>
      </div>
    </Link>
  );
}

// Skeleton mengikuti susunan ProjectCard supaya tidak ada lompatan layout saat data muncul.
function GridSkeleton({ count = 6 }) {
  const block = 'bg-slate-200/80 dark:bg-slate-800';
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card animate-pulse p-5 motion-reduce:animate-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`h-8 w-8 rounded-lg ${block}`} />
              <div className={`h-3 w-24 rounded ${block}`} />
            </div>
            <div className={`h-5 w-14 rounded-full ${block}`} />
          </div>
          <div className={`mt-4 h-5 w-3/4 rounded ${block}`} />
          <div className="mt-5 flex items-center justify-between">
            <div className={`h-3 w-14 rounded ${block}`} />
            <div className={`h-3 w-8 rounded ${block}`} />
          </div>
          <div className={`mt-2 h-1.5 w-full rounded-full ${block}`} />
          <div className="mt-4 flex items-center justify-between">
            <div className={`h-5 w-20 rounded-full ${block}`} />
            <div className={`h-4 w-24 rounded ${block}`} />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className={`h-6 w-6 rounded-full ${block}`} />
              <div className={`h-3 w-24 rounded ${block}`} />
            </div>
            <div className={`h-4 w-12 rounded ${block}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProjectsEmpty({ q, canCreate, onCreate }) {
  return (
    <EmptyState
      icon={FolderKanban}
      title="No projects found"
      description={q.hasFilters ? 'Try adjusting your filters.' : 'Create your first project to get started.'}
      action={canCreate && !q.hasFilters && <Button onClick={onCreate}><Plus size={16} /> New project</Button>}
    />
  );
}