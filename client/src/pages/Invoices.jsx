import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Plus, ReceiptText, Wallet, Clock } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import DataTable from '../components/ui/DataTable';
import DataToolbar, { FilterSelect } from '../components/common/DataToolbar';
import Pagination from '../components/ui/Pagination';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { EmptyState } from '../components/ui/States';
import InvoiceFormModal from '../components/invoices/InvoiceFormModal';
import useAsync from '../hooks/useAsync';
import useListQuery from '../hooks/useListQuery';
import { invoicesApi, clientsApi } from '../services';
import { INVOICE_STATUSES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';

const statusTabs = [
  { value: '', label: 'All' },
  ...INVOICE_STATUSES.map((s) => (typeof s === 'string' ? { value: s, label: s.replace(/_/g, ' ') } : s)),
];

const muted = 'text-slate-500 dark:text-slate-400';
const strong = 'text-slate-900 dark:text-slate-100';

export default function Invoices() {
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(false);

  const q = useListQuery((params) => invoicesApi.list(params), {
    initialFilters: { status: '', client_id: '' },
    initialSort: { field: 'invoice_date', dir: 'desc' },
  });
  const clients = useAsync(() => clientsApi.list({ limit: 100, sort: 'company_name', dir: 'asc' }), []);

  const totals = q.meta?.totals;
  const share = (part) =>
    Number(totals?.total_amount) > 0
      ? `${Math.round((Number(part) / Number(totals.total_amount)) * 100)}% of invoiced`
      : '';

  const columns = [
    {
      key: 'invoice_number',
      header: 'Invoice',
      sortable: true,
      render: (r) => (
        <div className="whitespace-nowrap">
          <p className={`font-semibold ${strong}`}>{r.invoice_number}</p>
          <p className={`text-xs ${muted}`}>{r.client_name}</p>
        </div>
      ),
    },
    {
      key: 'project_name',
      header: 'Project',
      render: (r) => (
        <span title={r.project_name} className="block max-w-[220px] truncate">{r.project_name || '—'}</span>
      ),
    },
    {
      key: 'invoice_date',
      header: 'Issued',
      sortable: true,
      render: (r) => <span className={`whitespace-nowrap ${muted}`}>{formatDate(r.invoice_date)}</span>,
    },
    {
      key: 'due_date',
      header: 'Due',
      sortable: true,
      render: (r) => (
        <span className={`whitespace-nowrap ${r.status === 'overdue' ? 'font-semibold text-rose-600 dark:text-rose-400' : muted}`}>
          {formatDate(r.due_date)}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (r) => <span className={`whitespace-nowrap font-semibold tabular-nums ${strong}`}>{formatCurrency(r.amount)}</span>,
    },
    {
      key: 'remaining_amount',
      header: 'Outstanding',
      // Amber dibuat font-medium (bukan semibold) supaya Amount tetap jadi angka utama di baris.
      render: (r) => (
        <span
          className={`whitespace-nowrap tabular-nums ${
            Number(r.remaining_amount) > 0 ? 'font-medium text-amber-600 dark:text-amber-400' : muted
          }`}
        >
          {formatCurrency(r.remaining_amount)}
        </span>
      ),
    },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <span className="whitespace-nowrap"><Badge value={r.status} dot /></span> },
  ];

  return (
    // Tidak memakai space-y-* di root: jarak di bawah header diatur lewat satu pembungkus supaya bisa dirapatkan.
    <div>
      <PageHeader
        title="Invoices"
        description="Billing, payments and outstanding balances."
        actions={<Button onClick={() => setFormOpen(true)}><Plus size={16} /> New invoice</Button>}
      />

      {/* md:-mt-2 merapatkan seluruh konten ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <div className="space-y-4 md:-mt-2">
        {/* Tiga ringkasan dalam satu kartu supaya lebih ringkas dan tabel jadi fokus */}
        {totals && (
          <section className="card grid divide-y divide-slate-200/70 overflow-hidden shadow-sm shadow-slate-900/[0.04] sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
            <Summary icon={ReceiptText} label="Total invoiced" value={totals.total_amount} tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300" />
            <Summary icon={Wallet} label="Collected" value={totals.total_paid} hint={share(totals.total_paid)} tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300" />
            <Summary icon={Clock} label="Outstanding" value={totals.total_outstanding} hint={share(totals.total_outstanding)} tone="bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300" />
          </section>
        )}

        <div
          role="group"
          aria-label="Filter by status"
          className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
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
            placeholder="Search invoice number or client…"
            hasFilters={q.hasFilters}
            onClear={q.clearFilters}
          >
            <FilterSelect
              value={q.filters.client_id}
              onChange={(v) => q.setFilter('client_id', v)}
              options={(clients.data?.data || []).map((c) => ({ value: String(c.id), label: c.company_name }))}
              placeholder="All clients"
            />
          </DataToolbar>

          {/* Header kolom diseragamkan (tidak ada yang kapital sendiri seperti PROJECT / OUTSTANDING) */}
          <div className="[&_td]:px-4 [&_td]:py-3.5 [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:normal-case [&_th]:tracking-normal">
            <DataTable
              columns={columns}
              rows={q.rows}
              loading={q.loading}
              error={q.error}
              onRetry={q.reload}
              sort={q.sort}
              onSort={q.toggleSort}
              onRowClick={(r) => navigate(`/invoices/${r.id}`)}
              empty={
                <EmptyState
                  icon={ReceiptText}
                  title="No invoices found"
                  description={q.hasFilters ? 'Try adjusting your filters.' : 'Create your first invoice.'}
                  action={!q.hasFilters && <Button onClick={() => setFormOpen(true)}><Plus size={16} /> New invoice</Button>}
                />
              }
            />
          </div>
          <Pagination meta={q.meta} onPageChange={q.setPage} />
        </Card>
      </div>

      <InvoiceFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => q.reload()} />
    </div>
  );
}

function Summary({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className="flex items-center gap-4 p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className={`text-sm ${muted}`}>{label}</p>
        <p className={`mt-0.5 text-2xl font-semibold leading-tight tabular-nums ${strong}`}>
          {formatCurrency(value, { compact: true })}
        </p>
        {hint && <p className={`mt-0.5 text-xs ${muted}`}>{hint}</p>}
      </div>
    </div>
  );
}