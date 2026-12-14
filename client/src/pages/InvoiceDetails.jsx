import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Plus, ReceiptText, Wallet, Clock } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import { Spinner, ErrorState, EmptyState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import InvoiceFormModal from '../components/invoices/InvoiceFormModal';
import PaymentModal from '../components/invoices/PaymentModal';
import useAsync from '../hooks/useAsync';
import { invoicesApi } from '../services';
import { formatCurrency, formatDate, titleCase } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const muted = 'text-slate-500 dark:text-slate-400';
const strong = 'text-slate-900 dark:text-slate-100';

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { hasRole } = useAuth();

  const { data: invoice, loading, error, reload } = useAsync(() => invoicesApi.get(id), [id]);
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (loading) return <Spinner label="Loading invoice…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!invoice) return null;

  const remaining = Number(invoice.amount) - Number(invoice.amount_paid);
  const paidPct = Number(invoice.amount) > 0 ? (Number(invoice.amount_paid) / Number(invoice.amount)) * 100 : 0;

  const remove = async () => {
    await invoicesApi.remove(invoice.id);
    toast.success('Invoice deleted');
    navigate('/invoices');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[{ label: 'Invoices', to: '/invoices' }, { label: invoice.invoice_number }]}
        title={invoice.invoice_number}
        description={<Link to={`/clients/${invoice.client_id}`} className="hover:underline">{invoice.client_name}</Link>}
        actions={
          <>
            <Button as={Link} to="/invoices" variant="ghost"><ArrowLeft size={16} /> Back</Button>
            <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil size={16} /> Edit</Button>
            {hasRole('admin') && <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} /> Delete</Button>}
          </>
        }
      />

      <Card>
        <CardBody>
          <div className="grid gap-5 sm:grid-cols-3">
            <Amount icon={ReceiptText} label="Total amount" value={invoice.amount} color={strong} />
            <Amount icon={Wallet} label="Amount paid" value={invoice.amount_paid} color="text-emerald-600 dark:text-emerald-400" />
            <Amount icon={Clock} label="Remaining" value={remaining} color="text-amber-600 dark:text-amber-400" />
          </div>
          <ProgressBar value={paidPct} className="mt-5" showLabel />
        </CardBody>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Invoice details" action={<Badge value={invoice.status} size="md" />} />
          <CardBody className="space-y-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Field label="Invoice date" value={formatDate(invoice.invoice_date)} />
              <Field label="Due date" value={formatDate(invoice.due_date)} alert={invoice.status === 'overdue'} />
              <Field label="Project" value={invoice.project_name || '—'} />
              <Field label="Last payment" value={formatDate(invoice.last_payment_date)} />
            </dl>

            {invoice.notes && (
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="label">Notes</p>
                <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{invoice.notes}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Payments"
            action={
              remaining > 0 && (
                <Button onClick={() => setPayOpen(true)} className="px-3 py-1.5 text-xs">
                  <Plus size={14} /> Record
                </Button>
              )
            }
          />
          <CardBody className="space-y-3">
            {invoice.payments.length === 0 && <EmptyState title="No payments yet" description={remaining > 0 ? 'Record the first payment.' : undefined} />}
            {invoice.payments.map((p) => (
              <div key={p.id} className="rounded-xl border border-l-4 border-slate-200 border-l-emerald-500 p-3 text-sm dark:border-slate-800 dark:border-l-emerald-500">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold tabular-nums ${strong}`}>{formatCurrency(p.amount)}</span>
                  <span className={`text-xs ${muted}`}>{formatDate(p.payment_date)}</span>
                </div>
                <p className={`mt-1 break-words text-xs ${muted}`}>
                  {titleCase(p.method)}{p.reference ? ` · ${p.reference}` : ''}
                </p>
                {p.recorded_by_name && <p className={`text-xs ${muted}`}>by {p.recorded_by_name}</p>}
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <InvoiceFormModal open={editOpen} onClose={() => setEditOpen(false)} invoice={invoice} onSaved={reload} />
      <PaymentModal open={payOpen} onClose={() => setPayOpen(false)} invoice={invoice} onSaved={reload} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title="Delete invoice"
        message={`Delete ${invoice.invoice_number} and its payment history?`}
        confirmLabel="Delete invoice"
      />
    </div>
  );
}

function Amount({ icon: Icon, label, value, color }) {
  return (
    <div>
      <p className={`flex items-center gap-2 text-sm ${muted}`}>
        <Icon size={15} /> {label}
      </p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{formatCurrency(value)}</p>
    </div>
  );
}

function Field({ label, value, alert }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
      <dt className={`text-xs ${muted}`}>{label}</dt>
      <dd className={`mt-0.5 font-medium ${alert ? 'text-rose-600 dark:text-rose-400' : strong}`}>{value}</dd>
    </div>
  );
}