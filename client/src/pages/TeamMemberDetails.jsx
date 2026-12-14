import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2 } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import { Spinner, ErrorState, EmptyState } from '../components/ui/States';
import useAsync from '../hooks/useAsync';
import { usersApi } from '../services';
import { formatDate, daysUntil } from '../utils/format';

const muted = 'text-slate-500 dark:text-slate-400';
const strong = 'text-slate-900 dark:text-slate-100';
const line = 'border-slate-200 dark:border-slate-800';
const divided = 'divide-y divide-slate-200 dark:divide-slate-800';
const rowLink =
  'px-5 py-3.5 text-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 dark:hover:bg-slate-800/50';

// Tinggi daftar dibatasi, sisanya digulir di dalam kartu
const scrollArea =
  'max-h-[24rem] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.300)_transparent] dark:[scrollbar-color:theme(colors.slate.700)_transparent]';

export default function TeamMemberDetails() {
  const { id } = useParams();
  const { data: member, loading, error, reload } = useAsync(() => usersApi.get(id), [id]);

  if (loading) return <Spinner label="Loading member…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!member) return null;

  const total = member.tasks.length;
  const completed = member.tasks.filter((t) => t.status === 'completed').length;
  const projects = [
    ...member.managed_projects.map((p) => ({ ...p, key: `m-${p.id}`, managed: true })),
    ...member.projects.map((p) => ({ ...p, key: `p-${p.id}` })),
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[{ label: 'Team', to: '/team' }, { label: member.name }]}
        title={member.name}
        description={member.department}
        actions={<Button as={Link} to="/team" variant="ghost"><ArrowLeft size={16} /> Back</Button>}
      />

      {/* Profil, ringkasan angka, dan kontak dalam satu kartu */}
      <Card className="overflow-hidden">
        <CardBody className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={member.name} src={member.avatar_url} size="lg" />
            <div>
              <p className={`text-lg font-semibold ${strong}`}>{member.name}</p>
              <div className="mt-1 flex gap-1.5">
                <Badge value={member.role} />
                <Badge value={member.status} label={member.status === 'active' ? 'Active' : 'Inactive'} />
              </div>
              <p className={`mt-1.5 text-xs ${muted}`}>Joined {formatDate(member.created_at)}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Metric label="Assigned tasks" value={total} />
            <Metric label="Projects managed" value={member.managed_projects.length} />
            <Metric label="Projects joined" value={member.projects.length} />
          </div>
        </CardBody>
        <dl className={`grid gap-4 border-t px-5 py-4 text-sm sm:grid-cols-3 ${line}`}>
          <Row icon={Mail} label="Email" value={member.email && <a href={`mailto:${member.email}`} className="break-all text-brand-600 hover:underline dark:text-indigo-300">{member.email}</a>} />
          <Row icon={Phone} label="Phone" value={member.phone} />
          <Row icon={Building2} label="Department" value={member.department} />
        </dl>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="min-w-0 overflow-hidden lg:col-span-2">
          <CardHeader title="Assigned tasks" description={`${completed} of ${total} completed`} />
          {total === 0 ? (
            <CardBody>
              <EmptyState title="No tasks assigned" />
            </CardBody>
          ) : (
            <ul className={`${divided} ${scrollArea}`}>
              {member.tasks.map((t) => {
                const late = t.status !== 'completed' && t.due_date && daysUntil(t.due_date) < 0;
                return (
                  <li key={t.id}>
                    <Link to={`/tasks?highlight=${t.id}`} className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${rowLink}`}>
                      <div className="min-w-0 flex-1 basis-48">
                        <p className={`font-semibold ${strong}`}>{t.name}</p>
                        <p className={`text-xs ${muted}`}>{t.project_name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge value={t.priority} />
                        <Badge value={t.status} />
                      </div>
                      <span className={`w-14 text-right text-xs tabular-nums ${late ? 'font-semibold text-rose-600 dark:text-rose-400' : muted}`}>
                        {formatDate(t.due_date, 'MMM d')}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader title="Projects" description={`${projects.length} total`} />
          {projects.length === 0 ? (
            <CardBody>
              <EmptyState title="Not on any projects yet" />
            </CardBody>
          ) : (
            <ul className={`${divided} ${scrollArea}`}>
              {projects.map((p) => (
                <li key={p.key}>
                  <Link to={`/projects/${p.id}`} className={`block ${rowLink}`}>
                    <p className={`font-semibold ${strong}`}>{p.name}</p>
                    {!p.managed && <p className={`text-xs ${muted}`}>{p.role_in_project}</p>}
                    <div className="mt-2 flex gap-1.5">
                      {p.managed && <Badge value="manager" label="Manager" />}
                      <Badge value={p.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 text-center dark:bg-slate-800/50">
      <p className={`text-2xl font-semibold tabular-nums ${strong}`}>{value}</p>
      <p className={`text-xs ${muted}`}>{label}</p>
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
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