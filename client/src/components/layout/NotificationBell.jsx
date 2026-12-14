import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Bell, CheckCheck } from 'lucide-react';
import Dropdown from '../ui/Dropdown';
import { notificationsApi } from '../../services';
import { fromNow } from '../../utils/format';

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setItems(res.data || []);
      setUnread(res.meta?.unread || 0);
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const markRead = async (id) => {
    await notificationsApi.markRead(id);
    load();
  };
  const markAll = async () => {
    await notificationsApi.markAllRead();
    load();
  };

  return (
    <Dropdown
      align="right"
      className="w-80 max-w-[calc(100vw-2rem)]"
      trigger={
        <button
          className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      }
    >
      <div className="flex items-center justify-between px-3 py-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Notifications</span>
          {unread > 0 && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
              {unread} new
            </span>
          )}
        </div>
        {unread > 0 && (
          <button
            onClick={markAll}
            className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-medium text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
          >
            <CheckCheck size={13} /> Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 space-y-0.5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {items.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Bell size={18} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">You're all caught up.</p>
          </div>
        )}
        {items.map((n) => (
          <Link
            key={n.id}
            to={n.link || '/notifications'}
            onClick={() => !n.is_read && markRead(n.id)}
            className={clsx(
              'flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60',
              !n.is_read && 'bg-brand-50/60 dark:bg-brand-500/5'
            )}
          >
            <span
              className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-transparent' : 'bg-brand-500')}
              aria-hidden
            />
            <div className="min-w-0">
              <p
                className={clsx(
                  'text-sm',
                  n.is_read ? 'text-slate-500 dark:text-slate-400' : 'font-medium text-slate-900 dark:text-slate-100'
                )}
              >
                {n.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{n.message}</p>
              <p className="mt-1 text-[11px] text-slate-400">{fromNow(n.created_at)}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
        <Link
          to="/notifications"
          className="block rounded-xl py-2 text-center text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
        >
          View all
        </Link>
      </div>
    </Dropdown>
  );
}