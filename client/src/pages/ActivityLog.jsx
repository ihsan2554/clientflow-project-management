import PageHeader from '../components/common/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import Pagination from '../components/ui/Pagination';
import { Spinner, ErrorState } from '../components/ui/States';
import ActivityTimeline from '../components/common/ActivityTimeline';
import useListQuery from '../hooks/useListQuery';
import { activitiesApi } from '../services';
import { formatDate } from '../utils/format';

// Mengelompokkan aktivitas per hari tanpa mengubah urutan dari server
function groupByDay(items) {
  const today = formatDate(new Date().toISOString());
  const yesterday = formatDate(new Date(Date.now() - 86400000).toISOString());

  return items.reduce((groups, item) => {
    const date = item.created_at ? formatDate(item.created_at) : 'Activity';
    const last = groups[groups.length - 1];

    if (last && last.date === date) {
      last.items.push(item);
    } else {
      const label = date === today ? 'Today' : date === yesterday ? 'Yesterday' : date;
      groups.push({ date, label, items: [item] });
    }
    return groups;
  }, []);
}

const muted = 'text-slate-500 dark:text-slate-400';

export default function ActivityLog() {
  const q = useListQuery((params) => activitiesApi.list(params), { defaultLimit: 25 });
  const groups = groupByDay(q.rows || []);
  const ready = !q.loading && !q.error;

  return (
    <div className="space-y-4">
      <PageHeader title="Activity log" description="A chronological record of everything happening in the workspace." />

      {q.loading && (
        <Card>
          <CardBody>
            <Spinner />
          </CardBody>
        </Card>
      )}
      {q.error && (
        <Card>
          <CardBody>
            <ErrorState message={q.error.message} onRetry={q.reload} />
          </CardBody>
        </Card>
      )}
      {ready && groups.length === 0 && (
        <Card>
          <CardBody>
            <ActivityTimeline items={[]} />
          </CardBody>
        </Card>
      )}

      {ready &&
        groups.map((group, index) => (
          <section key={`${group.date}-${index}`}>
            <h2 className="mb-2 flex items-baseline gap-2 px-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {group.label}
              {group.label !== group.date && <span className={`text-xs font-normal ${muted}`}>{group.date}</span>}
            </h2>

            <Card className="overflow-hidden">
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {group.items.map((item, i) => (
                  <li
                    key={item.id ?? i}
                    className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:px-5"
                  >
                    {/* Kelas di bawah menyembunyikan sisa garis timeline pada baris tunggal */}
                    <div className="min-w-0 flex-1 [&_.border-l-2]:!border-l-0 [&_.border-l]:!border-l-0 [&_.w-px]:hidden [&_li]:mb-0 [&_li]:pb-0 [&_li]:before:hidden [&_ol]:before:hidden">
                      <ActivityTimeline items={[item]} />
                    </div>
                    {item.created_at && (
                      <time
                        className={`shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium tabular-nums dark:bg-slate-800 ${muted}`}
                      >
                        {formatDate(item.created_at, 'HH:mm')}
                      </time>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        ))}

      <Card className="empty:hidden">
        <Pagination meta={q.meta} onPageChange={q.setPage} />
      </Card>
    </div>
  );
}