import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Pencil, Trash2, Mail, Phone, Globe, MapPin, Building2, ArrowLeft,
  Receipt, Wallet, FolderKanban, Activity,
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import ProgressBar from '../components/ui/ProgressBar';
import { Spinner, ErrorState, EmptyState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ClientFormModal from '../components/clients/ClientFormModal';
import NotesPanel from '../components/common/NotesPanel';
import ActivityTimeline from '../components/common/ActivityTimeline';
import useAsync from '../hooks/useAsync';
import { clientsApi, activitiesApi } from '../services';
import { formatCurrency, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const muted = 'text-slate-500 dark:text-slate-400';
const strong = 'text-slate-900 dark:text-slate-100';
const link = 'break-all text-brand-600 hover:underline dark:text-indigo-300';
const item =
  'rounded-xl border border-slate-200 p-4 dark:border-slate-800';
const clickable = `${item} transition-colors hover:border-brand-600 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 dark:hover:bg-slate-800/50`;

export default function ClientDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'manager');
  const canDelete = hasRole('admin');

  const { data: client, loading, error, reload } = useAsync(() => clientsApi.get(id), [id]);
  const activity = useAsync(
    () => activitiesApi.list({ entity_type: 'client', entity_id: id, limit: 30 }),
    [id]
  );

  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (loading) return <Spinner label="Loading client…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!client) return null;

  const remove = async () => {
    await clientsApi.remove(client.id);
    toast.success('Client deleted');
    navigate('/clients');
  };

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'projects', label: 'Projects', count: client.projects.length },
    { value: 'invoices', label: 'Invoices', count: client.invoices.length },
    { value: 'payments', label: 'Payments', count: client.payments.length },
    { value: 'notes', label: 'Notes', count: client.notes.length },
    { value: 'activity', label: 'Activity' },
  ];

  const billed = Number(client.stats.total_billed) || 0;
  const paid = Number(client.stats.total_paid) || 0;
  const collected = billed > 0 ? Math.min(100, Math.round((paid / billed) * 100)) : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[{ label: 'Clients', to: '/clients' }, { label: client.company_name }]}
        title={client.company_name}
        description={client.industry}
        actions={
          <>
            <Button as={Link} to="/clients" variant="ghost">
              <ArrowLeft size={16} /> Back
            </Button>
            {canEdit && (
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil size={16} /> Edit
              </Button>
            )}
            {canDelete && (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={16} /> Delete
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Receipt} label="Total billed" value={formatCurrency(billed, { compact: true })} />
        <Metric icon={Wallet} label="Total paid" value={formatCurrency(paid, { compact: true })}>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${collected}%` }} />
          </div>
          <p className={`mt-1 text-xs ${muted}`}>{collected}% of billed</p>
        </Metric>
        <Metric icon={FolderKanban} label="Projects" value={client.stats.total_projects} />
        <Metric icon={Activity} label="Active" value={client.stats.active_projects} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardBody className="space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <Avatar name={client.company_name} size="lg" />
              <div className="space-y-1">
                <p className={`font-semibold ${strong}`}>{client.company_name}</p>
                <Badge value={client.status} />
              </div>
            </div>
            <dl className="space-y-4 text-sm">
              <Row icon={Building2} label="Contact" value={client.contact_person} />
              <Row icon={Mail} label="Email" value={client.email && <a href={`mailto:${client.email}`} className={link}>{client.email}</a>} />
              <Row icon={Phone} label="Phone" value={client.phone} />
              <Row icon={Globe} label="Website" value={client.website && <a href={client.website} target="_blank" rel="noreferrer" className={link}>{client.website}</a>} />
              <Row icon={MapPin} label="Location" value={[client.city, client.state, client.country].filter(Boolean).join(', ')} />
            </dl>
          </CardBody>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <div className="overflow-x-auto">
            <Tabs tabs={tabs} active={tab} onChange={setTab} />
          </div>
          <CardBody>
            {tab === 'overview' && (
              <div className="space-y-4 text-sm">
                <Info label="Address">{client.address || '—'}</Info>
                <Info label="Notes">
                  {Array.isArray(client.notes) ? (
                    client.notes.length ? (
                      <button type="button" onClick={() => setTab('notes')} className={link}>
                        View notes ({client.notes.length})
                      </button>
                    ) : '—'
                  ) : (
                    client.notes || '—'
                  )}
                </Info>
                <div className={`flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-200 pt-4 text-xs dark:border-slate-800 ${muted}`}>
                  <span>Created {formatDate(client.created_at)}</span>
                  <span>Updated {formatDate(client.updated_at)}</span>
                </div>
              </div>
            )}

            {tab === 'projects' && (
              <div className="space-y-3">
                {client.projects.length === 0 && <EmptyState title="No projects" description="This client has no projects yet." />}
                {client.projects.map((p) => (
                  <Link key={p.id} to={`/projects/${p.id}`} className={`block ${clickable}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`font-semibold ${strong}`}>{p.name}</span>
                      <div className="flex gap-1.5">
                        <Badge value={p.priority} />
                        <Badge value={p.status} />
                      </div>
                    </div>
                    <div className={`mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs ${muted}`}>
                      <span>Manager: {p.manager_name || '—'}</span>
                      <span>Budget: {formatCurrency(p.budget, { compact: true })}</span>
                      <span>Due: {formatDate(p.deadline)}</span>
                    </div>
                    <ProgressBar value={p.progress} showLabel className="mt-3" />
                  </Link>
                ))}
              </div>
            )}

            {tab === 'invoices' && (
              <SimpleList
                items={client.invoices}
                empty="No invoices for this client."
                render={(i) => (
                  <Link key={i.id} to={`/invoices/${i.id}`} className={`flex items-center justify-between gap-3 ${clickable}`}>
                    <div>
                      <p className={`font-semibold ${strong}`}>{i.invoice_number}</p>
                      <p className={`text-xs ${muted}`}>Issued {formatDate(i.invoice_date)}, due {formatDate(i.due_date)}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className={`font-semibold tabular-nums ${strong}`}>{formatCurrency(i.amount)}</p>
                      <Badge value={i.status} />
                    </div>
                  </Link>
                )}
              />
            )}

            {tab === 'payments' && (
              <SimpleList
                items={client.payments}
                empty="No payments recorded."
                render={(p) => (
                  <div key={p.id} className={`flex items-center justify-between gap-3 ${item}`}>
                    <div>
                      <p className={`font-semibold tabular-nums ${strong}`}>{formatCurrency(p.amount)}</p>
                      <p className={`text-xs capitalize ${muted}`}>{p.invoice_number}, {p.method?.replace('_', ' ')}</p>
                    </div>
                    <span className={`text-xs ${muted}`}>{formatDate(p.payment_date)}</span>
                  </div>
                )}
              />
            )}

            {tab === 'notes' && (
              <NotesPanel entityType="client" entityId={client.id} notes={client.notes} onChange={reload} />
            )}

            {tab === 'activity' && (
              activity.loading ? <Spinner /> : <ActivityTimeline items={activity.data?.data || []} />
            )}
          </CardBody>
        </Card>
      </div>

      <ClientFormModal open={editOpen} onClose={() => setEditOpen(false)} client={client} onSaved={reload} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title="Delete client"
        message={`Delete "${client.company_name}" and all related projects, tasks and invoices?`}
        confirmLabel="Delete client"
      />
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <dt className={`text-xs ${muted}`}>{label}</dt>
        <dd className="text-slate-800 dark:text-slate-200">{value || '—'}</dd>
      </div>
    </div>
  );
}

function Info({ label, children }) {
  return (
    <div>
      <p className="label">{label}</p>
      <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">{children}</div>
    </div>
  );
}

function Metric({ icon: Icon, label, value, children }) {
  return (
    <Card>
      <CardBody>
        <div className={`flex items-center justify-between text-sm ${muted}`}>
          {label}
          <Icon size={16} />
        </div>
        <p className={`mt-1 text-2xl font-semibold tabular-nums ${strong}`}>{value}</p>
        {children}
      </CardBody>
    </Card>
  );
}

function SimpleList({ items, empty, render }) {
  if (!items.length) return <EmptyState title="Nothing here" description={empty} />;
  return <div className="space-y-3">{items.map(render)}</div>;
}