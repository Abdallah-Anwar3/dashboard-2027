import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDashboard } from '../context/DashboardContext';
import type { MonthlyChartDatum } from '../utils/metrics';

interface MonthlyBarChartProps {
  series: MonthlyChartDatum[];
}

export function MonthlyBarChart({ series }: MonthlyBarChartProps) {
  const { data, t } = useDashboard();
  const isDark = data.settings.theme === 'dark';
  const hasValues = series.some((item) => item.income > 0 || item.expense > 0);

  if (!hasValues) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-[#243041] dark:text-slate-400">
        {t.money.monthlyChartEmpty}
      </div>
    );
  }

  return (
    <div className="h-64 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={series}
          margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? '#1e2836' : '#e2e8f0'}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            cursor={{
              fill: isDark
                ? 'rgba(255, 255, 255, 0.04)'
                : 'rgba(15, 23, 42, 0.04)',
            }}
            contentStyle={{
              backgroundColor: isDark ? '#121821' : '#ffffff',
              borderColor: isDark ? '#253244' : '#e2e8f0',
              borderRadius: '0.75rem',
              color: isDark ? '#f1f5f9' : '#0f172a',
              fontSize: '13px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar
            dataKey="income"
            name={t.money.income}
            fill="#10b981"
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="expense"
            name={t.money.expense}
            fill={isDark ? '#475569' : '#94a3b8'}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
