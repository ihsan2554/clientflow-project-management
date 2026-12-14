import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { TASK_STATUSES, PRIORITIES } from '../../utils/constants';
import { tasksApi, projectsApi } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  name: '',
  description: '',
  project_id: '',
  assigned_to: '',
  priority: 'medium',
  status: 'todo',
  due_date: '',
  estimated_hours: 0,
  progress: 0,
};

function toForm(task) {
  if (!task) return EMPTY;
  return {
    ...EMPTY,
    ...task,
    project_id: task.project_id ?? '',
    assigned_to: task.assigned_to ?? '',
    due_date: task.due_date?.slice(0, 10) || '',
  };
}

export default function TaskFormModal({ open, onClose, task, onSaved, lockedProject }) {
  const toast = useToast();
  const isEdit = Boolean(task);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({ values: toForm(task) });

  const projectId = watch('project_id') || lockedProject?.id;

  useEffect(() => {
    if (!open) return;
    if (lockedProject) {
      setProjects([lockedProject]);
      reset({ ...toForm(task), project_id: lockedProject.id });
    } else {
      projectsApi.list({ limit: 100 }).then((r) => setProjects(r.data));
    }
  }, [open, lockedProject, task, reset]);

  useEffect(() => {
    if (!open || !projectId) {
      setMembers([]);
      return;
    }
    if (lockedProject?.members) {
      setMembers(lockedProject.members);
      return;
    }
    projectsApi
      .get(projectId)
      .then((p) => setMembers([...(p.members || []), ...(p.manager_name ? [] : [])]))
      .catch(() => setMembers([]));
  }, [open, projectId, lockedProject]);

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        assigned_to: values.assigned_to || null,
        due_date: values.due_date || null,
        estimated_hours: Number(values.estimated_hours) || 0,
        progress: Number(values.progress) || 0,
      };
      const saved = isEdit
        ? await tasksApi.update(task.id, payload)
        : await tasksApi.create(payload);
      toast.success(isEdit ? 'Task updated' : 'Task created');
      onSaved?.(saved);
      reset(EMPTY);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEdit ? 'Edit task' : 'New task'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>
            {isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Task name" required wrapperClass="sm:col-span-2" error={errors.name?.message}
          {...register('name', { required: 'Task name is required' })} />

        <Select label="Project" required disabled={Boolean(lockedProject)} error={errors.project_id?.message}
          {...register('project_id', { required: 'Project is required' })}>
          <option value="">Select a project…</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>

        <Select label="Assign to" {...register('assigned_to')}>
          <option value="">Unassigned</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </Select>

        <Select label="Status" {...register('status')}>
          {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        <Select label="Priority" {...register('priority')}>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>

        <Input label="Due date" type="date" {...register('due_date')} />
        <Input label="Estimated hours" type="number" min="0" step="0.5" {...register('estimated_hours')} />
        <Input label="Progress (%)" type="number" min="0" max="100" {...register('progress')} />

        <Textarea label="Description" wrapperClass="sm:col-span-2" rows={3} {...register('description')} />
      </form>
    </Modal>
  );
}
