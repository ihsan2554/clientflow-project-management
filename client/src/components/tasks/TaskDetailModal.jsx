import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2, ExternalLink } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Avatar from '../ui/Avatar';
import ProgressBar from '../ui/ProgressBar';
import { Select } from '../ui/Field';
import ConfirmDialog from '../ui/ConfirmDialog';
import { TASK_STATUSES } from '../../utils/constants';
import { tasksApi } from '../../services';
import { formatDate } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function TaskDetailModal({ open, taskId, onClose, onEdit, onChanged }) {
  const { user, hasRole } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open || !taskId) return;
    setLoading(true);
    tasksApi
      .get(taskId)
      .then(setTask)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [open, taskId, toast]);

  if (!open) return null;

  const canManage = hasRole('admin', 'manager');
  const canUpdate = canManage || task?.assigned_to === user?.id;

  const patch = async (fields) => {
    setSaving(true);
    try {
      const updated = await tasksApi.update(taskId, fields);
      setTask(updated);
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await tasksApi.remove(taskId);
    toast.success('Task deleted');
    onChanged?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={loading ? 'Loading…' : task?.name || 'Task'}
      size="lg"
      footer={
        canManage && task ? (
          <>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={15} /> Delete
            </Button>
            <Button variant="secondary" onClick={() => onEdit(task)}>
              <Pencil size={15} /> Edit
            </Button>
          </>
        ) : null
      }
    >
      {task && (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge value={task.priority} />
            <Badge value={task.status} />
            {task.is_overdue ? <Badge value="overdue" tone="rose" label="Overdue" /> : null}
          </div>

          <div className="flex items-center gap-2 text-slate-500">
            Project:
            <Link to={`/projects/${task.project_id}`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
              {task.project_name} <ExternalLink size={12} />
            </Link>
          </div>

          {task.description && (
            <p className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">{task.description}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Info label="Assignee" value={
              task.assignee_name ? (
                <span className="inline-flex items-center gap-1.5"><Avatar name={task.assignee_name} size="xs" />{task.assignee_name}</span>
              ) : 'Unassigned'
            } />
            <Info label="Due date" value={formatDate(task.due_date)} />
            <Info label="Estimated" value={`${task.estimated_hours || 0} h`} />
            <Info label="Logged" value={`${task.actual_hours || 0} h`} />
          </div>

          {canUpdate && (
            <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-semibold uppercase text-slate-400">Quick update</p>
              <Select
                label="Status"
                value={task.status}
                disabled={saving}
                onChange={(e) => patch({ status: e.target.value })}
              >
                {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
              <div>
                <label className="label">Progress: {task.progress}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={task.progress}
                  disabled={saving}
                  onChange={(e) => setTask({ ...task, progress: Number(e.target.value) })}
                  onMouseUp={(e) => patch({ progress: Number(e.target.value) })}
                  onTouchEnd={(e) => patch({ progress: Number(e.target.value) })}
                  className="w-full"
                />
                <ProgressBar value={task.progress} />
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title="Delete task"
        message={`Delete "${task?.name}"?`}
        confirmLabel="Delete"
      />
    </Modal>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-slate-700 dark:text-slate-200">{value || '—'}</p>
    </div>
  );
}
