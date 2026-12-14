import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import ProgressBar from '../ui/ProgressBar';
import { CHART_COLORS } from '../../utils/constants';
import { formatCurrency, titleCase } from '../../utils/format';

/* ------------------------------------------------------------------ */
/* Shared chart styling                                                */
/* ------------------------------------------------------------------ */

const axisProps = {
  tick: { fontSize: 12, fill: 'currentColor' },
  axisLine: false,
  tickLine: false,
  className: 'text-slate-400',
};

const gridProps = {
  strokeDasharray: '4 4',
  vertical: false,
  className: 'stroke-slate-200/70 dark:stroke-slate-800',
};

const legendProps = {
  iconType: 'circle',
  iconSize: 8,
  wrapperStyle: { fontSize: 12, paddingTop: 12 },
  formatter: (value) => <span className="text-slate-600 dark:text-slate-300">{value}</span>,
};

const barCursor = { fill: 'rgba(148,163,184,0.12)' };

/** Tooltip that follows light/dark mode (the old one was always white). */
function ChartTooltip({ active, payload, label, formatValue = (v) => v }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label != null && label !== '' && (
        <p className="mb-1.5 font-medium text-slate-900 dark:text-slate-100">{label}</p>
      )}
      <ul className="space-y-1">
        {payload.map((p, i) => (
          <li key={`${p.dataKey ?? p.name}-${i}`} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.fill ?? p.color }} />
            <span>{p.name}</span>
            <span className="ml-auto pl-4 font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {formatValue(p.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Charts                                                              */
/* ------------------------------------------------------------------ */

export function RevenueChart({ data }) {
  const series = (data || []).map((d) => ({
    month: formatMonth(d.month),
    Collected: Number(d.collected),
    Invoiced: Number(d.invoiced),
  }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={series} margin={{ left: -8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="rev-collected" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS[0]} stopOpacity={0.28} />
            <stop offset="100%" stopColor={CHART_COLORS[0]} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="rev-invoiced" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS[2]} stopOpacity={0.18} />
            <stop offset="100%" stopColor={CHART_COLORS[2]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="month" {...axisProps} dy={6} />
        <YAxis {...axisProps} tickFormatter={(v) => formatCurrency(v, { compact: true })} width={64} />
        <Tooltip content={<ChartTooltip formatValue={(v) => formatCurrency(v)} />} />
        <Legend {...legendProps} />
        <Area
          type="monotone"
          dataKey="Invoiced"
          stroke={CHART_COLORS[2]}
          fill="url(#rev-invoiced)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
        <Area
          type="monotone"
          dataKey="Collected"
          stroke={CHART_COLORS[0]}
          fill="url(#rev-collected)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function StatusPieChart({ data, nameKey = 'status', valueKey = 'count', totalLabel = 'Total' }) {
  const series = (data || []).map((d, i) => ({
    name: titleCase(d[nameKey]),
    value: Number(d[valueKey]),
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));
  if (!series.length) return <EmptyChart />;
  const total = series.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-[190px] w-[190px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={series}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={90}
              paddingAngle={3}
              cornerRadius={6}
              stroke="none"
            >
              {series.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{total}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{totalLabel}</p>
          </div>
        </div>
      </div>

      <ul className="grid w-full grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {series.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.fill }} />
            <span className="truncate text-slate-600 dark:text-slate-300">{d.name}</span>
            <span className="ml-auto font-medium tabular-nums text-slate-900 dark:text-slate-100">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TaskStatusChart({ data }) {
  const series = (data || []).map((d, i) => ({
    name: titleCase(d.status),
    Tasks: Number(d.count),
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));
  if (!series.length) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={series} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} dy={6} />
        <YAxis {...axisProps} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={barCursor} />
        <Bar dataKey="Tasks" radius={[8, 8, 0, 0]} maxBarSize={44}>
          {series.map((d) => (
            <Cell key={d.name} fill={d.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * Rendered as a list of bars (instead of a Recharts bar chart) so that long
 * project names are never squeezed onto two lines or cut off.
 */
export function ProjectProgressChart({ data }) {
  const items = (data || []).map((d) => ({ name: d.name, progress: Number(d.progress) }));
  if (!items.length) return <EmptyChart />;
  return (
    <ul className="h-[260px] space-y-4 overflow-y-auto pr-2">
      {items.map((d, i) => (
        <li key={`${d.name}-${i}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-700 dark:text-slate-200" title={d.name}>
              {d.name}
            </span>
            <span className="shrink-0 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {Math.round(d.progress)}%
            </span>
          </div>
          <ProgressBar value={d.progress} />
        </li>
      ))}
    </ul>
  );
}

export function CompletionTrendChart({ data }) {
  const series = (data || []).map((d) => ({ day: d.day.slice(5), Completed: Number(d.completed) }));
  if (!series.length) {
    return <EmptyChart label="No completed tasks yet" hint="Tasks finished in the last 14 days will show up here." />;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={series} margin={{ left: -20, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS[3]} stopOpacity={0.28} />
            <stop offset="100%" stopColor={CHART_COLORS[3]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="day" {...axisProps} dy={6} />
        <YAxis {...axisProps} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} />
        <Area
          type="monotone"
          dataKey="Completed"
          stroke={CHART_COLORS[3]}
          fill="url(#trend)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function WorkloadChart({ data }) {
  const series = (data || []).map((d) => ({
    name: d.assignee?.split(' ')[0] || '—',
    Open: Number(d.open),
    Completed: Number(d.completed),
  }));
  if (!series.length) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={series} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} dy={6} />
        <YAxis {...axisProps} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={barCursor} />
        <Legend {...legendProps} />
        <Bar dataKey="Open" stackId="a" fill={CHART_COLORS[2]} maxBarSize={40} />
        <Bar dataKey="Completed" stackId="a" fill={CHART_COLORS[3]} radius={[8, 8, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function EmptyChart({ label = 'No data yet', hint }) {
  return (
    <div className="flex h-[260px] flex-col items-center justify-center gap-3 text-center">
      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <BarChart3 size={20} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

function formatMonth(ym) {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleString('en-US', { month: 'short' });
}