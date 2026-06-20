"use client";

import { ReactNode, useMemo } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const COLORS = ["#4f46e5", "#0891b2", "#0d9488", "#d97706", "#e11d48", "#7c3aed", "#db2777", "#059669"];

const CHART_ANIMATION = {
  isAnimationActive: true,
  animationDuration: 900,
  animationEasing: "ease-out" as const,
};

const tooltipStyle = {
  borderRadius: "12px",
  border: "1px solid #e2e8f0",
  background: "rgba(255, 255, 255, 0.98)",
  boxShadow: "0 12px 32px rgba(15, 23, 42, 0.12)",
  fontSize: "12px",
  padding: "10px 12px",
};

function chartDataKey(data: unknown) {
  return JSON.stringify(data);
}

function ChartAnimatedShell({ dataKey, children }: { dataKey: string; children: ReactNode }) {
  return (
    <div key={dataKey} className="chart-enter h-full w-full">
      {children}
    </div>
  );
}

type MonthlyTrendPoint = {
  month: string;
  label: string;
  amount: number;
  change?: number | null;
};

type MonthlyTrendChartProps = {
  data: { month: string; amount: number; label?: string }[];
};

function formatCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function MonthlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: MonthlyTrendPoint }[];
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;
  const change = point.change;

  return (
    <div
      style={tooltipStyle}
      className="min-w-[140px] border border-slate-200 bg-white/95 dark:border-slate-700 dark:bg-slate-900/95"
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{point.label}</p>
      <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(point.amount)}</p>
      {change != null && (
        <p
          className={`mt-1 text-xs font-medium ${
            change > 0 ? "text-rose-600" : change < 0 ? "text-emerald-600" : "text-slate-500"
          }`}
        >
          {change > 0 ? "↑" : change < 0 ? "↓" : "→"} {Math.abs(change).toFixed(0)}% vs previous month
        </p>
      )}
    </div>
  );
}

export function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  const dataKey = useMemo(() => chartDataKey(data), [data]);

  if (data.length === 0) {
    return <ChartEmptyState label="Upload a statement to see your spending trend" />;
  }

  const enriched: MonthlyTrendPoint[] = data.map((item, index) => {
    const prev = index > 0 ? data[index - 1].amount : null;
    const change =
      prev && prev > 0 ? Math.round(((item.amount - prev) / prev) * 100) : index === 0 ? null : 0;

    return {
      month: item.month,
      label: item.label ?? item.month,
      amount: item.amount,
      change,
    };
  });

  const average = enriched.reduce((sum, item) => sum + item.amount, 0) / enriched.length;
  const peak = enriched.reduce((best, item) => (item.amount > best.amount ? item : best), enriched[0]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Average", value: formatCurrency(average), tone: "text-indigo-600 dark:text-indigo-400" },
          { label: "Peak month", value: peak.label, tone: "text-slate-900 dark:text-slate-100" },
          {
            label: "Latest",
            value: formatCurrency(enriched[enriched.length - 1]?.amount ?? 0),
            tone: "text-rose-600 dark:text-rose-400",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700/70 dark:bg-slate-800/50"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {stat.label}
            </p>
            <p className={`mt-0.5 truncate text-sm font-semibold tabular-nums ${stat.tone}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <ChartAnimatedShell dataKey={dataKey}>
        <div className="h-72 w-full">
          <ResponsiveContainer>
            <ComposedChart data={enriched} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="spendBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.55} />
                </linearGradient>
                <linearGradient id="spendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.28} />
                  <stop offset="55%" stopColor="#818cf8" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                dy={8}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                width={52}
              />
              <Tooltip content={<MonthlyTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.06)" }} />
              <ReferenceLine
                y={average}
                stroke="#94a3b8"
                strokeDasharray="6 4"
                label={{
                  value: "Avg",
                  position: "insideTopRight",
                  fill: "#94a3b8",
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                fill="url(#spendAreaGradient)"
                stroke="none"
                {...CHART_ANIMATION}
                animationBegin={0}
                animationDuration={1100}
              />
              <Bar
                dataKey="amount"
                fill="url(#spendBarGradient)"
                radius={[8, 8, 0, 0]}
                maxBarSize={36}
                barSize={28}
                {...CHART_ANIMATION}
                animationBegin={180}
                animationDuration={950}
              />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="#4338ca"
                strokeWidth={2}
                dot={{ r: 3.5, fill: "#4338ca", stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 5, fill: "#4338ca", stroke: "#fff", strokeWidth: 2 }}
                {...CHART_ANIMATION}
                animationBegin={360}
                animationDuration={1200}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartAnimatedShell>
    </div>
  );
}

type CategoryPieChartProps = {
  data: { category: string; amount: number }[];
};

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  const dataKey = useMemo(() => chartDataKey(data), [data]);

  if (data.length === 0) {
    return <ChartEmptyState label="Categories appear after your first upload" />;
  }

  return (
    <ChartAnimatedShell dataKey={dataKey}>
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="category"
              cx="50%"
              cy="45%"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={2}
              stroke="none"
              {...CHART_ANIMATION}
              animationBegin={120}
              animationDuration={1100}
            >
              {data.map((entry, index) => (
                <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, name]}
            />
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </ChartAnimatedShell>
  );
}

type IncomeExpenseChartProps = {
  data: { month: string; income: number; expense: number }[];
};

export function IncomeExpenseChart({ data }: IncomeExpenseChartProps) {
  const dataKey = useMemo(() => chartDataKey(data), [data]);

  if (data.length === 0) {
    return <ChartEmptyState label="Income vs expense comparison needs transaction data" />;
  }

  return (
    <ChartAnimatedShell dataKey={dataKey}>
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <BarChart data={data} barGap={4} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              dy={8}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
              width={48}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => `₹${Number(value ?? 0).toLocaleString("en-IN")}`}
            />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
            <Bar
              dataKey="income"
              name="Income"
              fill="#10b981"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
              {...CHART_ANIMATION}
              animationBegin={0}
              animationDuration={850}
            />
            <Bar
              dataKey="expense"
              name="Expense"
              fill="#f43f5e"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
              {...CHART_ANIMATION}
              animationBegin={160}
              animationDuration={850}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartAnimatedShell>
  );
}

function ChartEmptyState({ label }: { label: string }) {
  return (
    <div className="chart-enter flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
      <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
