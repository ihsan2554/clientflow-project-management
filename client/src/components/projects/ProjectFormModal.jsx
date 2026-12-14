import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { PROJECT_STATUSES, PRIORITIES } from '../../utils/constants';
import { projectsApi, clientsApi, usersApi } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  name: '',
  client_id: '',
  description: '',
  manager_id: '',
  start_date: '',
  deadline: '',
  budget: 0,
  status: 'planning',
  priority: 'medium',
  progress: 0,
};

function toForm(project) {
  if (!project) return EMPTY;
  return {
    ...EMPTY,
    ...project,
    client_id: project.client_id ?? '',
    manager_id: project.manager_id ?? '',
    start_date: project.start_date?.slice(0, 10) || '',
    deadline: project.deadline?.slice(0, 10) || '',
  };
}

export default function ProjectFormModal({ open, onClose, project, onSaved, lockedClientId }) {
  const toast = useToast();
  const isEdit = Boolean(project);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState([]);
  const [managers, setManagers] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ values: toForm(project) });

  useEffect(() => {
    if (!open) return;
    clientsApi.list({ limit: 100, sort: 'company_name', dir: 'asc' }).then((r) => setClients(r.data));
    usersApi.list({ limit: 100 }).then((r) => setManagers(r.data.filter((u) => u.role !== 'member')));
    if (lockedClientId) reset({ ...toForm(project), client_id: lockedClientId });
  }, [open, lockedClientId, project, reset]);

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        budget: Number(values.budget) || 0,
        progress: Number(values.progress) || 0,
        manager_id: values.manager_id || null,
        start_date: values.start_date || null,
        deadline: values.deadline || null,
      };
      const saved = isEdit
        ? await projectsApi.update(project.id, payload)
        : await projectsApi.create(payload);
      toast.success(isEdit ? 'Project updated' : 'Project created');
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
      title={isEdit ? 'Edit project' : 'New project'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Project name" required wrapperClass="sm:col-span-2" error={errors.name?.message}
          {...register('name', { required: 'Project name is required' })} />

        <Select label="Client" required error={errors.client_id?.message} disabled={Boolean(lockedClientId)}
          {...register('client_id', { required: 'Client is required' })}>
          <option value="">Select a client…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.company_name}</option>
          ))}
        </Select>

        <Select label="Project manager" {...register('manager_id')}>
          <option value="">Unassigned</option>
          {managers.map((m) => (
            <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
          ))}
        </Select>

        <Input label="Start date" type="date" {...register('start_date')} />
        <Input label="Deadline" type="date" {...register('deadline')} />

        <Input label="Budget (USD)" type="number" min="0" step="0.01" {...register('budget')} />
        <Input label="Progress (%)" type="number" min="0" max="100" {...register('progress')} />

        <Select label="Status" {...register('status')}>
          {PROJECT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        <Select label="Priority" {...register('priority')}>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>

        <Textarea label="Description" wrapperClass="sm:col-span-2" rows={3} {...register('description')} />
      </form>
    </Modal>
  );
}
