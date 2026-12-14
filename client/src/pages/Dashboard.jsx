import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  Users,
  FolderKanban,
  CheckCircle2,
  ListTodo,
  AlertTriangle,
  DollarSign,
  Clock,
  CalendarClock,
  ChevronRight,
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/dashboard/StatCard';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { CardsSkeleton, Skeleton, ErrorState, EmptyState } from '../components/ui/States';
import {
  RevenueChart,
  StatusPieChart,
  TaskStatusChart,
  ProjectProgressChart,
  CompletionTrendChart,
  WorkloadChart,
} from '../components/dashboard/charts';
import useAsync from '../hooks/useAsync';
import { dashboardApi } from '../services';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, fromNow } from '../utils/format';

// Shadow tipis untuk kartu supaya tidak "menempel" ke latar di mode terang
const CARD = 'shadow-sm shadow-slate-900/[0.04]';

// Shared look for list rows inside cards
const LIST = '-mx-3 space-y-0.5';
const ROW =
  'flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60';
// slate-500 di mode terang (slate-400 terlalu pucat di latar putih)
const EMPTY_TEXT = 'text-sm text-slate-500 dark:text-slate-400';
const META_TEXT = 'text-slate-500 dark:text-slate-400';

const PILL_TONES = {
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
};

function ViewAll({ to }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-0.5 text-sm font-medium text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
    >
      View all
      <ChevronRight
        size={15}
        className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
      />
    </Link>
  );
}

/** Heading that introduces a group of cards. */
function SectionHeading({ id, title, description }) {
  return (
    <div className="mb-4">
      <h2 id={id} className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
  );
}

/**
 * Body of a chart card: skeleton while loading, a visible error (with retry) if the request
 * failed, otherwise the chart. Failures are no longer hidden behind an empty "No data yet".
 */
function ChartBody({ state, skeleton = 'h-64', children }) {
  if (state.loading) return <Skeleton className={skeleton} />;
  if (state.error) {
    return (
      <ErrorState
        message={state.error.message || 'Could not load this chart.'}
        onRetry={() => state.reload().catch(() => {})}
      />
    );
  }
  return children;
}

/** Card title with a small counter next to it (hidden when the count is 0). */
function TitleWithCount({ title, count, tone = 'slate' }) {
  return (
    <span className="flex items-center gap-2">
      {title}
      {count > 0 && (
        <span className={clsx('rounded-full px-2 py-0.5 text-xs font-medium tabular-nums', PILL_TONES[tone])}>
          {count}
        </span>
      )}
    </span>
  );
}

/** Totals shown in the corner of the revenue card (summed from the same data as the chart). */
function RevenueSummary({ data }) {
  if (!data?.length) return null;
  const collected = data.reduce((sum, d) => sum + Number(d.collected || 0), 0);
  const invoiced = data.reduce((sum, d) => sum + Number(d.invoiced || 0), 0);
  const items = [
    { label: 'Collected', value: collected, dot: 'bg-brand-500' },
    { label: 'Invoiced', value: invoiced, dot: 'bg-amber-500' },
  ];
  return (
    <div className="hidden items-center gap-6 sm:flex">
      {items.map((i) => (
        <div key={i.label} className="text-right">
          <p className="flex items-center justify-end gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className={clsx('h-2 w-2 rounded-full', i.dot)} aria-hidden />
            {i.label}
          </p>
          <p className="mt-0.5 text-lg font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
            {formatCurrency(i.value, { compact: true })}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isFinance = user?.role !== 'member';

  const stats = useAsync(() => dashboardApi.stats(), []);
  const revenue = useAsync(() => dashboardApi.revenue(), [], { immediate: isFinance });
  const projects = useAsync(() => dashboardApi.projects(), []);
  const tasks = useAsync(() => dashboardApi.tasks(), []);
  const overview = useAsync(() => dashboardApi.overview(), []);

  const s = stats.data;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="A live overview of clients, projects, tasks and finances."
      />

      {/* ───────── Key numbers ─────────
          md:-mt-2 merapatkan kartu statistik ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <div className="md:-mt-2">
        {stats.loading && (
          <CardsSkeleton
            count={8}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            itemClassName="h-[104px] rounded-2xl"
          />
        )}
        {stats.error && (
          <div className={clsx('card', CARD)}>
            <ErrorState message={stats.error.message} onRetry={stats.reload} />
          </div>
        )}
        {s && (
          <div className="grid animate-slide-up gap-4 motion-reduce:animate-none sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Clients" value={s.total_clients} icon={Users} tone="brand" />
            <StatCard label="Active Projects" value={s.active_projects} icon={FolderKanban} tone="brand" hint={`${s.total_projects} total`} />
            <StatCard label="Completed Projects" value={s.completed_projects} icon={CheckCircle2} tone="emerald" />
            <StatCard label="Pending Tasks" value={s.pending_tasks} icon={ListTodo} tone="amber" />
            <StatCard label="Overdue Tasks" value={s.overdue_tasks} icon={AlertTriangle} tone="rose" danger={Number(s.overdue_tasks) > 0} />
            {isFinance ? (
              <>
                <StatCard label="Total Revenue" value={formatCurrency(s.total_revenue, { compact: true })} icon={DollarSign} tone="emerald" />
                <StatCard label="Pending Payments" value={formatCurrency(s.pending_payments, { compact: true })} icon={Clock} tone="amber" />
              </>
            ) : (
              <StatCard label="Completed Tasks" value={s.completed_tasks} icon={CheckCircle2} tone="emerald" />
            )}
            <StatCard label="Upcoming Deadlines" value={s.upcoming_deadlines} icon={CalendarClock} tone="slate" hint="next 14 days" />
          </div>
        )}
      </div>

      {/* ───────── Charts ───────── */}
      <section className="mt-8 animate-slide-up motion-reduce:animate-none" aria-labelledby="dash-analytics">
        <SectionHeading
          id="dash-analytics"
          title="Analytics"
          description="Revenue, project and task trends at a glance."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {isFinance && (
            <Card className={clsx('md:col-span-2', CARD)}>
              <CardHeader
                divider={false}
                title="Revenue over time"
                description="Collected vs invoiced, last 6 months"
                action={<RevenueSummary data={revenue.data} />}
              />
              <CardBody className="pt-4">
                <ChartBody state={revenue} skeleton="h-[280px]">
                  <RevenueChart data={revenue.data} />
                </ChartBody>
              </CardBody>
            </Card>
          )}

          <Card className={clsx('flex flex-col', CARD)}>
            <CardHeader divider={false} title="Project status distribution" description="Projects by current status" />
            <CardBody className="flex flex-1 flex-col justify-center pt-4">
              <ChartBody state={projects}>
                <StatusPieChart data={projects.data?.distribution} />
              </ChartBody>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader divider={false} title="Task completion by status" description="Tasks grouped by stage" />
            <CardBody className="pt-4">
              <ChartBody state={tasks}>
                <TaskStatusChart data={tasks.data?.by_status} />
              </ChartBody>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader divider={false} title="Project progress" description="Active projects by completion" />
            <CardBody className="pt-4">
              <ChartBody state={projects}>
                <ProjectProgressChart data={projects.data?.progress} />
              </ChartBody>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader divider={false} title="Completion trend" description="Tasks completed in the last 14 days" />
            <CardBody className="pt-4">
              <ChartBody state={tasks}>
                <CompletionTrendChart data={tasks.data?.weekly} />
              </ChartBody>
            </CardBody>
          </Card>

          <Card className={clsx('md:col-span-2 xl:col-span-3', CARD)}>
            <CardHeader divider={false} title="Team workload" description="Open vs completed tasks per member" />
            <CardBody className="pt-4">
              <ChartBody state={tasks}>
                <WorkloadChart data={tasks.data?.by_assignee} />
              </ChartBody>
            </CardBody>
          </Card>
        </div>
      </section>

      {/* ───────── Recent items ───────── */}
      <section className="mt-8 animate-slide-up motion-reduce:animate-none" aria-labelledby="dash-latest">
        <SectionHeading
          id="dash-latest"
          title="Latest updates"
          description="Recent changes and what needs your attention."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Card className={CARD}>
            <CardHeader divider={false} title="Recent projects" action={<ViewAll to="/projects" />} />
            <CardBody className="pt-3">
              {overview.loading && <Skeleton className="h-40" />}
              {overview.data?.recent_projects?.length === 0 && <p className={EMPTY_TEXT}>No projects yet.</p>}
              <div className={LIST}>
                {overview.data?.recent_projects?.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="block rounded-xl px-3 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{p.name}</p>
                        <p className={`mt-0.5 truncate text-xs ${META_TEXT}`}>{p.client_name}</p>
                      </div>
                      <Badge value={p.status} dot />
                    </div>
                    <ProgressBar value={p.progress} showLabel className="mt-3" />
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader divider={false} title="Recent clients" action={<ViewAll to="/clients" />} />
            <CardBody className="pt-3">
              {overview.loading && <Skeleton className="h-40" />}
              <div className={LIST}>
                {overview.data?.recent_clients?.slice(0, 5).map((c) => (
                  <Link key={c.id} to={`/clients/${c.id}`} className={ROW}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={c.company_name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{c.company_name}</p>
                        <p className={`truncate text-xs ${META_TEXT}`}>{c.contact_person}</p>
                      </div>
                    </div>
                    <Badge value={c.status} dot />
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className={clsx('md:col-span-2 xl:col-span-1', CARD)}>
            <CardHeader divider={false} title="Recent activity" action={<ViewAll to="/activity" />} />
            <CardBody className="pt-4">
              {overview.loading && <Skeleton className="h-40" />}
              {/* Timeline: a thin line connects each activity to the next one */}
              <ul className="space-y-4">
                {overview.data?.recent_activity?.slice(0, 6).map((a) => (
                  <li
                    key={a.id}
                    className="relative flex gap-3 text-sm after:absolute after:-bottom-4 after:left-3 after:top-7 after:w-px after:bg-slate-200 last:after:hidden dark:after:bg-slate-800"
                  >
                    <Avatar name={a.user_name || 'System'} size="xs" className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-slate-700 dark:text-slate-200">{a.description}</p>
                      <p className={`mt-0.5 text-xs ${META_TEXT}`}>{fromNow(a.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader
              divider={false}
              title={<TitleWithCount title="Upcoming deadlines" count={overview.data?.upcoming_deadlines?.length} />}
            />
            <CardBody className="pt-3">
              {overview.data?.upcoming_deadlines?.length === 0 && <p className={EMPTY_TEXT}>Nothing due soon.</p>}
              <div className={LIST}>
                {overview.data?.upcoming_deadlines?.map((d) => (
                  <Link key={d.id} to={`/projects/${d.id}`} className={ROW}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{d.name}</p>
                      <p className={`mt-0.5 text-xs ${META_TEXT}`}>{formatDate(d.deadline, 'MMM d')}</p>
                    </div>
                    {/* Tinggal <= 3 hari diberi warna amber supaya yang mendesak langsung terlihat */}
                    <span
                      className={clsx(
                        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
                        d.days_left <= 3 ? PILL_TONES.amber : PILL_TONES.slate
                      )}
                    >
                      {d.days_left <= 0 ? 'today' : `in ${d.days_left}d`}
                    </span>
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className={CARD}>
            <CardHeader
              divider={false}
              title={<TitleWithCount title="Overdue tasks" count={overview.data?.overdue_tasks?.length} tone="rose" />}
            />
            <CardBody className="pt-3">
              {overview.data?.overdue_tasks?.length === 0 && (
                <EmptyState title="No overdue tasks" description="The team is on track." />
              )}
              <div className={LIST}>
                {overview.data?.overdue_tasks?.map((t) => (
                  <Link key={t.id} to={`/tasks?highlight=${t.id}`} className={ROW}>
                    <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{t.name}</span>
                    <span className={clsx('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium', PILL_TONES.rose)}>
                      {t.days_overdue}d late
                    </span>
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          {isFinance && (
            <Card className={CARD}>
              <CardHeader
                divider={false}
                title={<TitleWithCount title="Pending invoices" count={overview.data?.pending_invoices?.length} tone="amber" />}
                action={<ViewAll to="/invoices" />}
              />
              <CardBody className="pt-3">
                {overview.data?.pending_invoices?.length === 0 && <p className={EMPTY_TEXT}>No outstanding invoices.</p>}
                <div className={LIST}>
                  {overview.data?.pending_invoices?.map((i) => (
                    <Link key={i.id} to={`/invoices/${i.id}`} className={ROW}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{i.invoice_number}</p>
                        <p className={`mt-0.5 truncate text-xs ${META_TEXT}`}>{i.client_name}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <p className="text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                          {formatCurrency(i.remaining_amount)}
                        </p>
                        <Badge value={i.status} dot />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}