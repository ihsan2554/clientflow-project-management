import { useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select } from '../ui/Field';
import { USER_ROLES } from '../../utils/constants';
import { usersApi } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = { name: '', email: '', password: '', role: 'member', department: '', phone: '', status: 'active' };

export default function UserFormModal({ open, onClose, member, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(member);
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ values: member ? { ...EMPTY, ...member, password: '' } : EMPTY });

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values };
      if (isEdit && !payload.password) delete payload.password;
      const saved = isEdit ? await usersApi.update(member.id, payload) : await usersApi.create(payload);
      toast.success(isEdit ? 'Member updated' : 'Member added');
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
      title={isEdit ? 'Edit team member' : 'Add team member'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>{isEdit ? 'Save' : 'Add member'}</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" required wrapperClass="sm:col-span-2" error={errors.name?.message}
          {...register('name', { required: 'Name is required' })} />
        <Input label="Email" type="email" required error={errors.email?.message}
          {...register('email', { required: 'Email is required' })} />
        <Input
          label={isEdit ? 'New password (optional)' : 'Password'}
          type="password"
          required={!isEdit}
          error={errors.password?.message}
          {...register('password', isEdit ? { minLength: { value: 6, message: 'Min 6 characters' } } : { required: 'Password is required', minLength: { value: 6, message: 'Min 6 characters' } })}
        />
        <Select label="Role" {...register('role')}>
          {USER_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </Select>
        <Select label="Status" {...register('status')}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
        <Input label="Department" {...register('department')} />
        <Input label="Phone" {...register('phone')} />
      </form>
    </Modal>
  );
}
