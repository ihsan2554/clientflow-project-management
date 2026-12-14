import {
  Activity,
  UserPlus,
  FileText,
  DollarSign,
  CheckCircle2,
  FolderPlus,
  StickyNote,
  RefreshCw,
  LogIn,
} from 'lucide-react';
import Avatar from '../ui/Avatar';
import { fromNow } from '../../utils/format';
import { EmptyState } from '../ui/States';

const ICONS = {
  'project.created': FolderPlus,
  'project.updated': RefreshCw,
  'project.status_changed': RefreshCw,
  'client.created': UserPlus,
  'client.updated': RefreshCw,
  'task.created': FileText,
  'task.status_changed': CheckCircle2,
  'member.assigned': UserPlus,
  'member.removed': UserPlus,
  'invoice.created': FileText,
  'invoice.updated': FileText,
  'payment.recorded': DollarSign,
  'note.added': StickyNote,
  'auth.login': LogIn,
};

export default function ActivityTimeline({ items = [], showAvatar = true }) {
  if (!items.length) {
    return <EmptyState icon={Activity} title="No activity yet" description="Actions on this record will show up here." />;
  }
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6 dark:border-slate-800">
      {items.map((item) => {
        const Icon = ICONS[item.action] || Activity;
        return (
          <li key={item.id} className="relative">
            <span className="absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full border border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900">
              <Icon size={12} />
            </span>
            <div className="flex items-start gap-2">
              {showAvatar && <Avatar name={item.user_name || 'System'} size="xs" />}
              <div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{item.description}</p>
                <p className="text-xs text-slate-400">{fromNow(item.created_at)}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
