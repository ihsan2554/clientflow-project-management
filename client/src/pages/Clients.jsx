import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Plus, Building2, Trash2, Pencil } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import DataTable from '../components/ui/DataTable';
import DataToolbar, { FilterSelect } from '../components/common/DataToolbar';
import Pagination from '../components/ui/Pagination';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import { EmptyState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ClientFormModal from '../components/clients/ClientFormModal';
import useAsync from '../hooks/useAsync';
import useListQuery from '../hooks/useListQuery';
import { clientsApi } from '../services';
import { CLIENT_STATUSES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const statusTabs = [
  { value: '', label: 'All' },
  ...CLIENT_STATUSES.map((s) =>
    typeof s === 'string' ? { value: s, label: s.replace(/_/g, ' ') } : s
  ),
];

const iconButton =
  'rounded-lg p-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600';

export default function Clients() {
  const navigate = useNavigate();
  const toast = useToast();
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'manager');
  const canDelete = hasRole('admin');

  const q = useListQuery((params) => clientsApi.list(params), {
    initialFilters: { status: '', industry: '' },
    initialSort: { field: 'created_at', dir: 'desc' },
  });
  const industries = useAsync(() => clientsApi.industries(), []);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (client) => {
    setEditing(client);
    setFormOpen(true);
  };

  const remove = async () => {
    await clientsApi.remove(deleting.id);
    toast.success('Client deleted');
    q.reload();
  };

  const muted = 'text-slate-500 dark:text-slate-400';

  const columns = [
    {
      key: 'company_name',
      header: 'Company',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-3 whitespace-nowrap">
          <Avatar name={r.company_name} size="sm" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{r.company_name}</p>
            <p className={`text-xs ${muted}`}>{r.contact_person}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (r) => (
        <span title={r.email} className={`block max-w-[200px] truncate text-[13px] ${muted}`}>
          {r.email}
        </span>
      ),
    },
    {
      key: 'industry',
      header: 'Industry',
      sortable: true,
      render: (r) =>
        r.industry ? (
          <span className="whitespace-nowrap text-slate-700 dark:text-slate-200">{r.industry}</span>
        ) : (
          <span className={muted}>—</span>
        ),
    },
    {
      key: 'project_count',
      header: 'Projects',
      sortable: true,
      render: (r) => (
        <span className="inline-flex min-w-[1.75rem] justify-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {r.project_count}
        </span>
      ),
    },
    {
      key: 'total_billed',
      header: 'Billed',
      render: (r) => (
        <span className="whitespace-nowrap font-semibold tabular-nums text-slate-800 dark:text-slate-200">
          {formatCurrency(r.total_billed, { compact: true })}
        </span>
      ),
    },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <Badge value={r.status} dot /> },
    {
      key: 'created_at',
      header: 'Added',
      sortable: true,
      render: (r) => <span className={`whitespace-nowrap ${muted}`}>{formatDate(r.created_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      cellClassName: 'text-right',
      render: (r) =>
        canEdit && (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {/* Ikon dibuat kalem; merah baru muncul saat hover supaya tabel tidak terlihat ramai */}
            <button
              onClick={() => openEdit(r)}
              className={`${iconButton} text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-brand-300`}
              aria-label="Edit"
              title="Edit"
            >
              <Pencil size={15} />
            </button>
            {canDelete && (
              <button
                onClick={() => setDeleting(r)}
                className={`${iconButton} text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400`}
                aria-label="Delete"
                title="Delete"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ),
    },
  ];

  return (
    // Tidak memakai space-y-*: jarak antar bagian diatur manual supaya ruang di bawah header tidak berlebih.
    <div>
      <PageHeader
        title="Clients"
        description="Companies you work with and their engagement status."
        actions={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus size={16} /> New client
            </Button>
          )
        }
      />

      {/* Filter status. md:-mt-2 merapatkan tab ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <div
        role="group"
        aria-label="Filter by status"
        className="mb-4 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-slate-100 p-1 md:-mt-2 dark:bg-slate-800/80"
      >
        {statusTabs.map((s) => {
          const active = q.filters.status === s.value;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={active}
              onClick={() => q.setFilter('status', s.value)}
              className={clsx(
                'whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600',
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04]">
        <DataToolbar
          search={q.search}
          onSearch={q.setSearch}
          placeholder="Search company, contact or email…"
          hasFilters={q.hasFilters}
          onClear={q.clearFilters}
        >
          <FilterSelect
            value={q.filters.industry}
            onChange={(v) => q.setFilter('industry', v)}
            options={(industries.data || []).map((i) => ({ value: i, label: i }))}
            placeholder="All industries"
          />
        </DataToolbar>

        {/* Header kolom diseragamkan (tidak ada yang kapital sendiri seperti EMAIL / BILLED) */}
        <div className="[&_td]:px-4 [&_td]:py-3 [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:normal-case [&_th]:tracking-normal">
          <DataTable
            columns={columns}
            rows={q.rows}
            loading={q.loading}
            error={q.error}
            onRetry={q.reload}
            sort={q.sort}
            onSort={q.toggleSort}
            onRowClick={(r) => navigate(`/clients/${r.id}`)}
            empty={
              <EmptyState
                icon={Building2}
                title="No clients found"
                description={q.hasFilters ? 'Try adjusting your filters.' : 'Add your first client to get started.'}
                action={canEdit && !q.hasFilters && <Button onClick={openCreate}><Plus size={16} /> New client</Button>}
              />
            }
          />
        </div>
        <Pagination meta={q.meta} onPageChange={q.setPage} />
      </Card>

      <ClientFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        client={editing}
        onSaved={() => q.reload()}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Delete client"
        message={`Delete "${deleting?.company_name}"? This also removes its projects, tasks and invoices.`}
        confirmLabel="Delete client"
      />
    </div>
  );
}