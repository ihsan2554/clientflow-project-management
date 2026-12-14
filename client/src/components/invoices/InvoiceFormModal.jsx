import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { invoicesApi, clientsApi, projectsApi } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  invoice_number: '',
  client_id: '',
  project_id: '',
  invoice_date: new Date().toISOString().slice(0, 10),
  due_date: '',
  amount: '',
  status: 'draft',
  notes: '',
};

export default function InvoiceFormModal({ open, onClose, invoice, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(invoice);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    values: invoice
      ? {
          ...EMPTY,
          ...invoice,
          project_id: invoice.project_id ?? '',
          invoice_date: invoice.invoice_date?.slice(0, 10),
          due_date: invoice.due_date?.slice(0, 10),
        }
      : EMPTY,
  });

  const clientId = watch('client_id');

  useEffect(() => {
    if (!open) return;
    clientsApi.list({ limit: 100, sort: 'company_name', dir: 'asc' }).then((r) => setClients(r.data));
    if (!isEdit) invoicesApi.nextNumber().then((r) => setValue('invoice_number', r.invoice_number));
  }, [open, isEdit, setValue]);

  useEffect(() => {
    if (!clientId) {
      setProjects([]);
      return;
    }
    projectsApi.list({ client_id: clientId, limit: 100 }).then((r) => setProjects(r.data));
  }, [clientId]);

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        amount: Number(values.amount),
        project_id: values.project_id || null,
      };
      if (isEdit) delete payload.invoice_number;
      const saved = isEdit
        ? await invoicesApi.update(invoice.id, payload)
        : await invoicesApi.create(payload);
      toast.success(isEdit ? 'Invoice updated' : 'Invoice created');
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
      title={isEdit ? 'Edit invoice' : 'New invoice'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>{isEdit ? 'Save changes' : 'Create invoice'}</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Invoice number" disabled {...register('invoice_number')} />
        <Select label="Status" {...register('status')}>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          {isEdit && <option value="paid">Paid</option>}
          {isEdit && <option value="partially_paid">Partially paid</option>}
          {isEdit && <option value="overdue">Overdue</option>}
        </Select>

        <Select label="Client" required error={errors.client_id?.message}
          {...register('client_id', { required: 'Client is required' })}>
          <option value="">Select client…</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
        </Select>
        <Select label="Project (optional)" {...register('project_id')}>
          <option value="">No project</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>

        <Input label="Invoice date" type="date" required error={errors.invoice_date?.message}
          {...register('invoice_date', { required: 'Invoice date is required' })} />
        <Input label="Due date" type="date" required error={errors.due_date?.message}
          {...register('due_date', { required: 'Due date is required' })} />

        <Input label="Amount (USD)" type="number" min="0" step="0.01" required wrapperClass="sm:col-span-2"
          error={errors.amount?.message}
          {...register('amount', { required: 'Amount is required', min: { value: 0, message: 'Must be positive' } })} />

        <Textarea label="Notes" wrapperClass="sm:col-span-2" {...register('notes')} />
      </form>
    </Modal>
  );
}
