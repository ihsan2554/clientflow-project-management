import { useState } from 'react';
import { Trash2, Send } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/States';
import { notesApi } from '../../services';
import { fromNow } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function NotesPanel({ entityType, entityId, notes = [], onChange }) {
  const { user, hasRole } = useAuth();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    try {
      await notesApi.create({ entity_type: entityType, entity_id: entityId, body: body.trim() });
      setBody('');
      toast.success('Note added');
      onChange?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await notesApi.remove(deleting.id);
    toast.success('Note deleted');
    onChange?.();
  };

  const canDelete = (note) => hasRole('admin', 'manager') || note.created_by === user?.id;

  return (
    <div>
      <form onSubmit={add} className="flex items-start gap-2">
        <Avatar name={user?.name} size="sm" className="mt-1" />
        <div className="flex-1">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            placeholder="Add a note…"
            className="input resize-none"
          />
          <div className="mt-2 flex justify-end">
            <Button type="submit" loading={saving} disabled={!body.trim()}>
              <Send size={14} /> Add note
            </Button>
          </div>
        </div>
      </form>

      <div className="mt-4 space-y-3">
        {notes.length === 0 && <EmptyState title="No notes yet" description="Notes you add appear here." />}
        {notes.map((note) => (
          <div key={note.id} className="flex gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
            <Avatar name={note.author_name || 'Unknown'} size="sm" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {note.author_name || 'Unknown'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">{fromNow(note.created_at)}</span>
                  {canDelete(note) && (
                    <button onClick={() => setDeleting(note)} className="text-slate-300 hover:text-rose-500" aria-label="Delete note">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{note.body}</p>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Delete note"
        message="This note will be permanently removed."
        confirmLabel="Delete"
      />
    </div>
  );
}
