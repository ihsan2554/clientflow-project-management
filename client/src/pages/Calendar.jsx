import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight, FolderKanban, CheckSquare, ReceiptText } from 'lucide-react';
import clsx from 'clsx';
import PageHeader from '../components/common/PageHeader';
import { Card } from '../components/ui/Card';
import { Spinner, ErrorState } from '../components/ui/States';
import useAsync from '../hooks/useAsync';
import { calendarApi } from '../services';

// Memakai skala warna bawaan Tailwind (indigo / amber / emerald) supaya chip
// tetap terbaca di mode gelap. Class ditulis penuh agar terdeteksi Tailwind.
const TYPE_META = {
  project: {
    icon: FolderKanban,
    dot: 'bg-indigo-500',
    chip: 'border-indigo-500 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20',
  },
  task: {
    icon: CheckSquare,
    dot: 'bg-amber-500',
    chip: 'border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20',
  },
  invoice: {
    icon: ReceiptText,
    dot: 'bg-emerald-500',
    chip: 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20',
  },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const NAV_BTN =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:text-slate-300 dark:hover:bg-slate-800';

export default function Calendar() {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(new Date());

  const range = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
    const gridEnd = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
    return { gridStart, gridEnd };
  }, [cursor]);

  const { data: events, loading, error, reload } = useAsync(
    () =>
      calendarApi.events({
        from: format(range.gridStart, 'yyyy-MM-dd'),
        to: format(range.gridEnd, 'yyyy-MM-dd'),
      }),
    [range.gridStart.getTime(), range.gridEnd.getTime()]
  );

  const today = new Date();
  const days = eachDayOfInterval({ start: range.gridStart, end: range.gridEnd });
  const eventsByDay = (events || []).reduce((acc, ev) => {
    const key = ev.date?.slice(0, 10);
    (acc[key] = acc[key] || []).push(ev);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Project deadlines, task due dates and invoice due dates."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => setCursor(addMonths(cursor, -1))}
                className={NAV_BTN}
                aria-label="Previous month"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-[140px] px-2 text-center text-sm font-semibold text-slate-800 dark:text-slate-100">
                {format(cursor, 'MMMM yyyy')}
              </span>
              <button
                type="button"
                onClick={() => setCursor(addMonths(cursor, 1))}
                className={NAV_BTN}
                aria-label="Next month"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCursor(new Date())}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Today
            </button>
          </div>
        }
      />

      {/* md:-mt-2 merapatkan legend ke header; hapus kalau mau jarak standar seperti halaman lain. */}
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400 md:-mt-2">
        {Object.entries(TYPE_META).map(([k, m]) => (
          <span key={k} className="flex items-center gap-2">
            <span aria-hidden="true" className={clsx('h-2.5 w-2.5 rounded-full', m.dot)} /> {k[0].toUpperCase() + k.slice(1)}
          </span>
        ))}
      </div>

      <Card className="overflow-hidden shadow-sm shadow-slate-900/[0.04]">
        {error && <ErrorState message={error.message} onRetry={reload} />}
        {!error && (
          <div className="relative overflow-x-auto">
            <div
              aria-busy={loading}
              className={clsx(
                'grid min-w-[760px] grid-cols-7 text-sm transition-opacity',
                loading && 'pointer-events-none opacity-50'
              )}
            >
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="border-b border-slate-200/70 bg-slate-50/70 px-2 py-2.5 text-center text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400"
                >
                  {d}
                </div>
              ))}
              {days.map((day, i) => {
                const key = format(day, 'yyyy-MM-dd');
                const dayEvents = eventsByDay[key] || [];
                const inMonth = isSameMonth(day, cursor);
                const isToday = isSameDay(day, today);
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                const lastCol = i % 7 === 6;
                const lastRow = i >= days.length - 7;
                const hidden = dayEvents.slice(3);
                return (
                  <div
                    key={key}
                    className={clsx(
                      // Tinggi minimum sedikit dikurangi supaya lebih banyak minggu terlihat tanpa scroll;
                      // garis kisi dibuat lebih jelas di mode terang.
                      'min-h-[100px] border-slate-200/70 p-2 dark:border-slate-800',
                      !lastCol && 'border-r',
                      !lastRow && 'border-b',
                      isToday
                        ? 'bg-indigo-50/60 dark:bg-indigo-500/5'
                        : !inMonth
                        ? 'bg-slate-50/70 dark:bg-slate-900/40'
                        : isWeekend
                        ? 'bg-slate-50/40 dark:bg-slate-900/20'
                        : ''
                    )}
                  >
                    <div className="mb-1.5">
                      <span
                        aria-current={isToday ? 'date' : undefined}
                        className={clsx(
                          'grid h-6 w-6 place-items-center rounded-full text-xs',
                          isToday
                            ? 'bg-indigo-600 font-semibold text-white shadow-sm'
                            : inMonth
                            ? 'font-medium text-slate-700 dark:text-slate-200'
                            : 'text-slate-400 dark:text-slate-600'
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const meta = TYPE_META[ev.type] || TYPE_META.task;
                        const Icon = meta.icon;
                        return (
                          <button
                            type="button"
                            key={ev.id}
                            onClick={() => navigate(ev.link)}
                            className={clsx(
                              'flex w-full items-center gap-1.5 truncate rounded-md border-l-2 px-1.5 py-1 text-left text-[11px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60',
                              meta.chip
                            )}
                            title={ev.title}
                          >
                            <Icon size={11} className="shrink-0" />
                            <span className="truncate">{ev.title}</span>
                          </button>
                        );
                      })}
                      {hidden.length > 0 && (
                        <p
                          className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400"
                          title={hidden.map((e) => e.title).join('\n')}
                        >
                          +{hidden.length} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {loading && (
              <div className="absolute inset-0 grid place-items-center">
                <Spinner label="Loading calendar…" />
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}