import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowLeft, Pencil, Trash2, Plus, UserPlus, CalendarClock, Flag, Wallet, UserRound, X, Activity,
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
import ProjectFormModal from '../components/projects/ProjectFormModal';
import AddMemberModal from '../components/projects/AddMemberModal';
import TaskFormModal from '../components/tasks/TaskFormModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import KanbanBoard from '../components/tasks/KanbanBoard';
import NotesPanel from '../components/common/NotesPanel';
import ActivityTimeline from '../components/common/ActivityTimeline';
import useAsync from '../hooks/useAsync';
import { projectsApi, tasksApi } from '../services';
import { formatCurrency, formatDate, daysUntil } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// Garis pemisah antar-tile ringkasan: 1 kolom (mobile), 2 kolom (sm), 4 kolom (lg).
// Ditulis penuh supaya terbaca Tailwind.
const STAT_EDGES = [
  'border-b sm:border-r lg:border-b-0',
  'border-b lg:border-b-0 lg:border-r',
  'border-b sm:border-b-0 sm:border-r',
  '',
];

// Status yang dianggap selesai -> deadline tidak diberi tanda "terlambat".
// Sesuaikan dengan nilai di PROJECT_STATUSES kalau berbeda (sama dengan halaman Projects).
const CLOSED_STATUSES = ['completed', 'cancelled'];

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, hasRole } = useAuth();

  const { data: project, loading, error, reload } = useAsync(() => projectsApi.get(id), [id]);
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removingMember, setRemovingMember] = useState(null);

  if (loading) return <Spinner label="Loading project…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!project) return null;

  const isManager = hasRole('admin') || project.manager_id === user?.id;
  const canManage = hasRole('admin', 'manager');
  const fin = project.financials || { budget: 0, amount_paid: 0, remaining_amount: 0, total_invoiced: 0 };
  const paidPct = fin.budget > 0 ? (Number(fin.amount_paid) / Number(fin.budget)) * 100 : 0;
  const progressPct = Math.round(Number(project.progress) || 0);

  // Deadline: overdue (merah), tinggal <= 7 hari (kuning), selain itu netral.
  const closed = CLOSED_STATUSES.includes(project.status);
  const dLeft = daysUntil(project.deadline);
  const hasLeft = !closed && dLeft != null;
  const overdue = hasLeft && dLeft < 0;
  const soon = hasLeft && !overdue && dLeft <= 7;
  let deadlineHint = null;
  if (hasLeft) {
    if (overdue) deadlineHint = `${Math.abs(dLeft)} days overdue`;
    else if (dLeft === 0) deadlineHint = 'Due today';
    else deadlineHint = `${dLeft} days left`;
  }

  const removeProject = async () => {
    await projectsApi.remove(project.id);
    toast.success('Project deleted');
    navigate('/projects');
  };

  const removeMember = async () => {
    await projectsApi.removeMember(project.id, removingMember.id);
    toast.success('Member removed');
    reload();
  };

  const changeTaskStatus = async (task, status) => {
    try {
      await tasksApi.update(task.id, { status });
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'tasks', label: 'Tasks', count: project.tasks.length },
    { value: 'team', label: 'Team', count: project.members.length },
    { value: 'financials', label: 'Financials' },
    { value: 'activity', label: 'Activity' },
    { value: 'notes', label: 'Notes', count: project.notes.length },
  ];

  const stats = [
    { icon: Activity, tone: 'indigo', label: 'Status', value: <Badge value={project.status} size="md" /> },
    { icon: Flag, tone: 'amber', label: 'Priority', value: <Badge value={project.priority} size="md" /> },
    {
      icon: CalendarClock,
      tone: overdue ? 'rose' : soon ? 'amber' : 'sky',
      label: 'Deadline',
      value: formatDate(project.deadline),
      hint: deadlineHint,
      hintTone: overdue
        ? 'font-medium text-rose-600 dark:text-rose-400'
        : soon
          ? 'font-medium text-amber-600 dark:text-amber-400'
          : 'text-slate-500 dark:text-slate-400',
    },
    {
      icon: Wallet,
      tone: 'emerald',
      label: 'Budget',
      value: formatCurrency(project.budget, { compact: true }),
      hint: `${formatCurrency(fin.remaining_amount, { compact: true })} remaining`,
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Projects', to: '/projects' }, { label: project.name }]}
        title={project.name}
        description={
          <Link
            to={`/clients/${project.client_id}`}
            className="rounded transition-colors hover:text-indigo-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 dark:hover:text-indigo-300"
          >
            {project.client_name}
          </Link>
        }
        actions={
          <>
            <Button as={Link} to="/projects" variant="ghost"><ArrowLeft size={16} /> Back</Button>
            {canManage && <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil size={16} /> Edit</Button>}
            {hasRole('admin') && <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} /> Delete</Button>}
          </>
        }
      />

      {/* Ringkasan + progress dalam satu kartu */}
      <section className="card overflow-hidden shadow-sm shadow-slate-900/[0.04]">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <SummaryTile key={s.label} {...s} className={STAT_EDGES[i]} />
          ))}
        </div>
        <div className="border-t border-slate-200/70 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Overall progress</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {project.completed_task_count} of {project.task_count} tasks complete
              </p>
            </div>
            <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
              {progressPct}
              <span className="ml-0.5 text-base font-medium text-slate-400">%</span>
            </p>
          </div>
          <ProgressBar value={progressPct} className="mt-3" />
        </div>
      </section>

      {/* Tab konten */}
      <Card className="mt-4 overflow-hidden shadow-sm shadow-slate-900/[0.04]">
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        <CardBody>
          {tab === 'overview' && (
            <div className="space-y-7">
              <section>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Description</h4>
                <p
                  className={clsx(
                    'mt-2 max-w-prose whitespace-pre-wrap text-[15px] leading-relaxed',
                    project.description ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500'
                  )}
                >
                  {project.description || 'No description provided.'}
                </p>
              </section>

              {/* Detail proyek: grid rapi, tidak bergantung pada panjang deskripsi */}
              <section>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Details</h4>
                <dl className="mt-3 grid gap-x-8 gap-y-5 rounded-xl bg-slate-50/80 p-5 ring-1 ring-slate-200/70 sm:grid-cols-2 lg:grid-cols-3 dark:bg-slate-800/30 dark:ring-slate-800">
                  <DetailItem label="Client">
                    <Link
                      to={`/clients/${project.client_id}`}
                      className="text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {project.client_name}
                    </Link>
                  </DetailItem>
                  <DetailItem label="Project manager">
                    {project.manager_name ? (
                      <span className="inline-flex max-w-full items-center gap-2">
                        <Avatar name={project.manager_name} size="xs" />
                        <span className="truncate">{project.manager_name}</span>
                      </span>
                    ) : (
                      <span className="font-normal text-slate-400 dark:text-slate-500">Unassigned</span>
                    )}
                  </DetailItem>
                  <DetailItem label="Team size">{`${project.member_count} members`}</DetailItem>
                  <DetailItem label="Start date">{formatDate(project.start_date)}</DetailItem>
                  <DetailItem label="Deadline">{formatDate(project.deadline)}</DetailItem>
                  <DetailItem label="Created">{formatDate(project.created_at)}</DetailItem>
                </dl>
              </section>
            </div>
          )}

          {tab === 'tasks' && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">{project.tasks.length} tasks</p>
                {canManage && (
                  <Button onClick={() => { setEditingTask(null); setTaskFormOpen(true); }}>
                    <Plus size={15} /> Add task
                  </Button>
                )}
              </div>
              {project.tasks.length === 0 ? (
                <EmptyState title="No tasks yet" description="Break this project down into tasks." />
              ) : (
                <KanbanBoard
                  tasks={project.tasks}
                  canDrag={isManager}
                  onStatusChange={changeTaskStatus}
                  onTaskClick={(t) => setDetailTaskId(t.id)}
                />
              )}
            </div>
          )}

          {tab === 'team' && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">{project.members.length} team members</p>
                {canManage && (
                  <Button onClick={() => setMemberOpen(true)}><UserPlus size={15} /> Add member</Button>
                )}
              </div>
              {project.manager_name && (
                <div className="mb-2.5 flex items-center justify-between rounded-xl border border-indigo-200/70 bg-indigo-50/60 p-3.5 dark:border-indigo-500/20 dark:bg-indigo-500/5">
                  <div className="flex items-center gap-3">
                    <Avatar name={project.manager_name} />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-50">{project.manager_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Project Manager</p>
                    </div>
                  </div>
                  <Badge value="manager" />
                </div>
              )}
              {/* Anggota tim: 2 kolom di layar lebar supaya tidak memanjang ke bawah */}
              <div className="grid gap-2.5 md:grid-cols-2">
                {project.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/40"
                  >
                    <Link
                      to={`/team/${m.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50"
                    >
                      <Avatar name={m.name} src={m.avatar_url} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-50">{m.name}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{m.role_in_project} · {m.task_count} tasks</p>
                      </div>
                    </Link>
                    {canManage && (
                      <button
                        onClick={() => setRemovingMember(m)}
                        className="btn-ghost rounded-lg p-1.5 text-slate-400 hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/50"
                        aria-label="Remove member"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {project.members.length === 0 && (
                  <div className="md:col-span-2">
                    <EmptyState icon={UserRound} title="No members assigned" description="Add people to this project." />
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'financials' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FinanceTile label="Total budget" value={formatCurrency(project.budget)} />
              <FinanceTile label="Total invoiced" value={formatCurrency(fin.total_invoiced)} tone="indigo" />
              <FinanceTile label="Amount paid" value={formatCurrency(fin.amount_paid)} tone="emerald" />
              <FinanceTile label="Remaining" value={formatCurrency(fin.remaining_amount)} tone="amber" />

              <div className="col-span-full rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
                <div className="mb-2.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Payment progress</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">{Math.round(paidPct)}%</span>
                </div>
                <ProgressBar value={paidPct} />
              </div>

              <div className="col-span-full">
                <h4 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">Invoices</h4>
                {project.invoices.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    No invoices linked to this project.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {project.invoices.map((i) => (
                      <Link
                        key={i.id}
                        to={`/invoices/${i.id}`}
                        className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/5"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-100">{i.invoice_number}</span>
                        <span className="flex items-center gap-3 tabular-nums text-slate-700 dark:text-slate-200">
                          {formatCurrency(i.amount)}
                          <Badge value={i.status} />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'activity' && <ActivityTimeline items={project.activities} />}

          {tab === 'notes' && (
            <NotesPanel entityType="project" entityId={project.id} notes={project.notes} onChange={reload} />
          )}
        </CardBody>
      </Card>

      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} project={project} onSaved={reload} />
      <AddMemberModal open={memberOpen} onClose={() => setMemberOpen(false)} project={project} onSaved={reload} />
      <TaskFormModal
        open={taskFormOpen}
        onClose={() => setTaskFormOpen(false)}
        task={editingTask}
        lockedProject={project}
        onSaved={reload}
      />
      <TaskDetailModal
        open={Boolean(detailTaskId)}
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
        onEdit={(t) => { setDetailTaskId(null); setEditingTask(t); setTaskFormOpen(true); }}
        onChanged={reload}
      />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={removeProject}
        title="Delete project"
        message={`Delete "${project.name}" and all of its tasks?`}
        confirmLabel="Delete project"
      />
      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        onConfirm={removeMember}
        title="Remove team member"
        message={`Remove ${removingMember?.name} from this project?`}
        confirmLabel="Remove"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Komponen kecil                                                      */
/* ------------------------------------------------------------------ */

// Class ditulis penuh supaya terdeteksi Tailwind
const TILE_TONES = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
};

function SummaryTile({
  icon: Icon,
  label,
  value,
  hint,
  hintTone = 'text-slate-500 dark:text-slate-400',
  tone = 'indigo',
  className = '',
}) {
  return (
    <div className={`flex items-start gap-3.5 border-slate-200/70 p-5 dark:border-slate-800 ${className}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TILE_TONES[tone]}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {/* Tinggi nilai dipatok supaya badge (Status/Priority) sejajar dengan teks (Deadline/Budget) */}
        <div className="mt-1 flex min-h-[1.75rem] items-center text-lg font-semibold leading-tight text-slate-900 dark:text-slate-50">
          {value}
        </div>
        {hint && <p className={`mt-1 text-xs ${hintTone}`}>{hint}</p>}
      </div>
    </div>
  );
}

function DetailItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1.5 truncate text-sm font-medium text-slate-900 dark:text-slate-50">{children}</dd>
    </div>
  );
}

function FinanceTile({ label, value, tone = 'slate' }) {
  const tones = {
    slate: { text: 'text-slate-900 dark:text-slate-50', dot: 'bg-slate-400 dark:bg-slate-500' },
    indigo: { text: 'text-indigo-600 dark:text-indigo-300', dot: 'bg-indigo-500' },
    emerald: { text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
    amber: { text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  };
  const t = tones[tone];
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
      <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span className={`h-2 w-2 rounded-full ${t.dot}`} />
        {label}
      </p>
      <p className={`mt-2 truncate text-xl font-semibold tabular-nums ${t.text}`}>{value}</p>
    </div>
  );
}