import { useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { CLIENT_STATUSES } from '../../utils/constants';
import { clientsApi } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  company_name: '',
  contact_person: '',
  email: '',
  phone: '',
  website: '',
  industry: '',
  address: '',
  city: '',
  state: '',
  country: '',
  status: 'lead',
  notes: '',
};

export default function ClientFormModal({ open, onClose, client, onSaved }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(client);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ values: client ? { ...EMPTY, ...client } : EMPTY });

  const submit = async (values) => {
    setSaving(true);
    try {
      const saved = isEdit
        ? await clientsApi.update(client.id, values)
        : await clientsApi.create(values);
      toast.success(isEdit ? 'Client updated' : 'Client created');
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
      title={isEdit ? 'Edit client' : 'New client'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>
            {isEdit ? 'Save changes' : 'Create client'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Company name" required error={errors.company_name?.message}
          {...register('company_name', { required: 'Company name is required' })} />
        <Input label="Contact person" required error={errors.contact_person?.message}
          {...register('contact_person', { required: 'Contact person is required' })} />
        <Input label="Email" type="email" required error={errors.email?.message}
          {...register('email', {
            required: 'Email is required',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
          })} />
        <Input label="Phone" {...register('phone')} />
        <Input label="Website" placeholder="https://" {...register('website')} />
        <Input label="Industry" {...register('industry')} />
        <Select label="Status" {...register('status')}>
          {CLIENT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
        <Input label="Address" {...register('address')} />
        <Input label="City" {...register('city')} />
        <Input label="State / Region" {...register('state')} />
        <Input label="Country" {...register('country')} />
        <Textarea label="Notes" wrapperClass="sm:col-span-2" {...register('notes')} />
      </form>
    </Modal>
  );
}
