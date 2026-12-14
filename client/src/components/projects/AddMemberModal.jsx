import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Select, Input } from '../ui/Field';
import { usersApi, projectsApi } from '../../services';
import { useToast } from '../../context/ToastContext';

export default function AddMemberModal({ open, onClose, project, onSaved }) {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('Contributor');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    usersApi.list({ limit: 100, status: 'active' }).then((r) => setUsers(r.data));
    setUserId('');
    setRole('Contributor');
  }, [open]);

  const existingIds = new Set((project?.members || []).map((m) => m.id));
  const available = users.filter((u) => !existingIds.has(u.id));

  const submit = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await projectsApi.addMember(project.id, { user_id: Number(userId), role_in_project: role });
      toast.success('Team member added');
      onSaved?.();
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
      title="Add team member"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={submit} loading={saving} disabled={!userId}>Add member</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Select label="Team member" value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="">Select someone…</option>
          {available.map((u) => (
            <option key={u.id} value={u.id}>{u.name} · {u.role}</option>
          ))}
        </Select>
        <Input label="Role on project" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Frontend Developer" />
      </div>
    </Modal>
  );
}
