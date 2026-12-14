import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Plus, Pencil, Trash2, Mail, UsersRound } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import DataToolbar, { FilterSelect } from '../components/common/DataToolbar';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { EmptyState, CardsSkeleton, ErrorState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import UserFormModal from '../components/team/UserFormModal';
import useListQuery from '../hooks/useListQuery';
import { usersApi } from '../services';
import { USER_ROLES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const roleTabs = [
  { value: '', label: 'All roles' },
  ...USER_ROLES.map((r) => (typeof r === 'string' ? { value: r, label: r.replace(/_/g, ' ') } : r)),
];

const muted = 'text-slate-500 dark:text-slate-400';
const strong = 'text-slate-900 dark:text-slate-100';
const ring = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600';
const iconButton = `rounded-lg p-2 transition-colors ${ring}`;

export default function Team() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const isAdmin = hasRole('admin');

  const q = useListQuery((params) => usersApi.list(params), {
    initialFilters: { role: '', status: '' },
    initialSort: { field: 'name', dir: 'asc' },
    defaultLimit: 24,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const remove = async () => {
    await usersApi.remove(deleting.id);
    toast.success('Member removed');
    q.reload();
  };

  const openForm = (member) => {
    setEditing(member);
    setFormOpen(true);
  };

  // Pembanding bar beban kerja: anggota tersibuk di halaman ini
  const maxTasks = Math.max(1, ...(q.rows || []).map((m) => Number(m.open_task_count) || 0));

  return (
    // Tidak memakai space-y-*: jarak antar bagian diatur manual supaya ruang di bawah header tidak berlebih.
    <div>
      <PageHeader
        title="Team"
        description="People in your workspace and their workload."
        actions={isAdmin && <Button onClick={() => openForm(null)}><Plus size={16} /> Add member</Button>}
      />

      {/* Filter role. md:-mt-2 merapatkan tab ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <div
        role="group"
        aria-label="Filter by role"
        className="mb-4 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-slate-100 p-1 md:-mt-2 dark:bg-slate-800/80"
      >
        {roleTabs.map((r) => {
          const active = q.filters.role === r.value;
          return (
            <button
              key={r.value}
              type="button"
              aria-pressed={active}
              onClick={() => q.setFilter('role', r.value)}
              className={clsx(
                'whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition-colors',
                ring,
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
              )}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04]">
        <DataToolbar
          search={q.search}
          onSearch={q.setSearch}
          placeholder="Search name or email…"
          hasFilters={q.hasFilters}
          onClear={q.clearFilters}
        >
          <FilterSelect
            value={q.filters.status}
            onChange={(v) => q.setFilter('status', v)}
            options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]}
            placeholder="Any status"
          />
        </DataToolbar>

        <div className="p-4 sm:p-5">
          {q.loading && <CardsSkeleton count={8} />}
          {q.error && <ErrorState message={q.error.message} onRetry={q.reload} />}
          {!q.loading && !q.error && q.rows.length === 0 && (
            <EmptyState icon={UsersRound} title="No team members found" description={q.hasFilters ? 'Try adjusting filters.' : 'Add your first team member.'} />
          )}
          {!q.loading && !q.error && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {q.rows.map((m) => (
                <article
                  key={m.id}
                  className="card flex flex-col p-4 shadow-sm shadow-slate-900/[0.04] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-slate-900/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-brand-500/40 dark:hover:shadow-black/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/team/${m.id}`} className={`flex min-w-0 items-center gap-3 rounded-lg ${ring}`}>
                      <Avatar name={m.name} src={m.avatar_url} size="lg" />
                      <div className="min-w-0">
                        <p className={`truncate font-semibold ${strong}`}>{m.name}</p>
                        <p className={`truncate text-xs ${muted}`}>{m.department || '—'}</p>
                        <div className="mt-1.5 flex gap-1.5">
                          <Badge value={m.role} />
                          {m.status === 'inactive' && <Badge value="inactive" label="Inactive" />}
                        </div>
                      </div>
                    </Link>
                    {isAdmin && (
                      <div className="-mr-1 -mt-1 flex shrink-0">
                        {/* Ikon kalem; merah baru muncul saat hover supaya kartu tidak terlihat ramai */}
                        <button
                          onClick={() => openForm(m)}
                          className={`${iconButton} text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-brand-300`}
                          aria-label="Edit"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleting(m)}
                          className={`${iconButton} text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400`}
                          aria-label="Remove"
                          title="Remove"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className={`mt-4 flex min-w-0 items-center gap-2 text-[13px] ${muted}`}>
                    <Mail size={13} className="shrink-0" />
                    <span className="truncate" title={m.email}>{m.email}</span>
                  </div>

                  {/* Statistik + bar beban kerja dikelompokkan dalam satu panel */}
                  <div className="mt-4 overflow-hidden rounded-xl bg-slate-50 ring-1 ring-slate-200/60 dark:bg-slate-800/40 dark:ring-slate-700/50">
                    <div className="grid grid-cols-2 divide-x divide-slate-200/70 dark:divide-slate-700/60">
                      <Stat label="Projects" value={m.project_count} />
                      <Stat label="Open tasks" value={m.open_task_count} />
                    </div>
                    <div className="px-3 pb-3" title="Open tasks compared with the busiest member on this page">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/60">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${((Number(m.open_task_count) || 0) / maxTasks) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <Pagination meta={q.meta} onPageChange={q.setPage} />
      </Card>

      <UserFormModal open={formOpen} onClose={() => setFormOpen(false)} member={editing} onSaved={() => q.reload()} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Remove team member"
        message={`Remove ${deleting?.name}? They will be unassigned from projects and tasks.`}
        confirmLabel="Remove"
      />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="px-3 py-2.5">
      <p className={`text-xl font-semibold leading-none tabular-nums ${strong}`}>{value}</p>
      <p className={`mt-1.5 text-xs ${muted}`}>{label}</p>
    </div>
  );
}