import { useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { PAYMENT_METHODS } from '../../utils/constants';
import { invoicesApi } from '../../services';
import { formatCurrency } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export default function PaymentModal({ open, onClose, invoice, onSaved }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const remaining = Number(invoice?.amount || 0) - Number(invoice?.amount_paid || 0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    values: {
      amount: remaining > 0 ? remaining.toFixed(2) : '',
      payment_date: new Date().toISOString().slice(0, 10),
      method: 'bank_transfer',
      reference: '',
      notes: '',
    },
  });

  const submit = async (values) => {
    setSaving(true);
    try {
      const saved = await invoicesApi.recordPayment(invoice.id, {
        ...values,
        amount: Number(values.amount),
      });
      toast.success('Payment recorded');
      onSaved?.(saved);
      reset();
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
      title="Record payment"
      description={`${invoice?.invoice_number} · ${formatCurrency(remaining)} remaining`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={saving}>Record payment</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4">
        <Input
          label="Amount (USD)"
          type="number"
          min="0.01"
          step="0.01"
          required
          error={errors.amount?.message}
          {...register('amount', {
            required: 'Amount is required',
            min: { value: 0.01, message: 'Must be greater than 0' },
            max: { value: remaining, message: `Cannot exceed ${formatCurrency(remaining)}` },
          })}
        />
        <Input label="Payment date" type="date" required error={errors.payment_date?.message}
          {...register('payment_date', { required: 'Date is required' })} />
        <Select label="Method" {...register('method')}>
          {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
        <Input label="Reference" placeholder="Transaction / cheque number" {...register('reference')} />
        <Textarea label="Notes" rows={2} {...register('notes')} />
      </form>
    </Modal>
  );
}
