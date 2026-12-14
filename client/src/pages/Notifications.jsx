import { Link } from 'react-router-dom';
import { Bell, CheckCheck, AlertTriangle, Wallet, Clock, ListChecks, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Spinner, ErrorState, EmptyState } from '../components/ui/States';
import useAsync from '../hooks/useAsync';
import { notificationsApi } from '../services';
import { fromNow } from '../utils/format';
import { useToast } from '../context/ToastContext';

// Ikon dan warna dipilih dari tipe/judul notifikasi
const kinds = [
  { match: /overdue/, icon: AlertTriangle, tone: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300' },
  { match: /payment/, icon: Wallet, tone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300' },
  { match: /deadline|due/, icon: Clock, tone: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300' },
  { match: /task|assign/, icon: ListChecks, tone: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300' },
];
const fallbackKind = { icon: Bell, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' };

const getKind = (n) => {
  const text = `${n.type || ''} ${n.title || ''}`.toLowerCase();
  return kinds.find((k) => k.match.test(text)) || fallbackKind;
};

export default function Notifications() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => notificationsApi.list(), []);

  const items = data?.data || [];
  const unread = data?.meta?.unread || 0;

  const markRead = async (id) => {
    await notificationsApi.markRead(id);
    reload();
  };
  const markAll = async () => {
    await notificationsApi.markAllRead();
    toast.success('All notifications marked as read');
    reload();
  };

  return (
    // Tidak memakai space-y-*; jarak ke header diatur lewat md:-mt-2 di kartu.
    <div>
      <PageHeader
        title="Notifications"
        description={unread > 0 ? `${unread} unread` : 'You are all caught up.'}
        actions={unread > 0 && <Button variant="secondary" onClick={markAll}><CheckCheck size={16} /> Mark all read</Button>}
      />

      {/* md:-mt-2 merapatkan kartu ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04] md:-mt-2">
        {loading && items.length === 0 && <Spinner />}
        {error && <ErrorState message={error.message} onRetry={reload} />}
        {!loading && !error && items.length === 0 && (
          <EmptyState icon={Bell} title="No notifications" description="Task assignments, deadlines and payments will appear here." />
        )}
        <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {items.map((n) => {
            const { icon: Icon, tone } = getKind(n);
            return (
              <li key={n.id}>
                <Link
                  to={n.link || '#'}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className={clsx(
                    'group relative flex items-center gap-4 px-4 py-3.5 transition-colors sm:px-5',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600',
                    n.is_read
                      ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      : 'bg-brand-50/60 hover:bg-brand-50 dark:bg-brand-500/10 dark:hover:bg-brand-500/20'
                  )}
                >
                  {/* Penanda belum dibaca: garis di tepi kiri + titik di samping judul + teks tebal */}
                  {!n.is_read && (
                    <span aria-hidden="true" className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-brand-500" />
                  )}
                  <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tone)}>
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    {/* Judul di kiri, waktu di kanan: baris jadi lebih ringkas dan mudah dipindai */}
                    <div className="flex items-center justify-between gap-3">
                      <p
                        className={clsx(
                          'flex min-w-0 items-center gap-2 text-sm',
                          n.is_read
                            ? 'font-medium text-slate-700 dark:text-slate-300'
                            : 'font-semibold text-slate-900 dark:text-white'
                        )}
                      >
                        <span className="truncate">{n.title}</span>
                        {!n.is_read && (
                          <>
                            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                            <span className="sr-only">Unread</span>
                          </>
                        )}
                      </p>
                      <span className="shrink-0 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {fromNow(n.created_at)}
                      </span>
                    </div>
                    <p
                      className={clsx(
                        'mt-0.5 text-sm',
                        n.is_read ? 'text-slate-500 dark:text-slate-400' : 'text-slate-600 dark:text-slate-300'
                      )}
                    >
                      {n.message}
                    </p>
                  </div>
                  {n.link && (
                    <ChevronRight
                      size={18}
                      className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}