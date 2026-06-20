"use client";

import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";

type MoneyFlowDiagramProps = {
  income: number;
  rent: number;
  emi: number;
  savingsGoal: number;
};

type FlowSegment = {
  key: string;
  label: string;
  amount: number;
  barClass: string;
  textClass: string;
  chipClass: string;
};

function formatCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function MoneyFlowDiagram({ income, rent, emi, savingsGoal }: MoneyFlowDiagramProps) {
  const flow = useMemo(() => {
    const left = income - rent - emi - savingsGoal;
    const segments: FlowSegment[] = [];

    if (rent > 0) {
      segments.push({
        key: "rent",
        label: "Rent",
        amount: rent,
        barClass: "bg-amber-500",
        textClass: "text-amber-700 dark:text-amber-300",
        chipClass: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10",
      });
    }

    if (emi > 0) {
      segments.push({
        key: "emi",
        label: "EMI",
        amount: emi,
        barClass: "bg-rose-500",
        textClass: "text-rose-700 dark:text-rose-300",
        chipClass: "border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10",
      });
    }

    if (savingsGoal > 0) {
      segments.push({
        key: "goal",
        label: "Goal",
        amount: savingsGoal,
        barClass: "bg-indigo-500",
        textClass: "text-indigo-700 dark:text-indigo-300",
        chipClass: "border-indigo-200 bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10",
      });
    }

    segments.push({
      key: "left",
      label: left >= 0 ? "Left" : "Shortfall",
      amount: Math.abs(left),
      barClass: left >= 0 ? "bg-cyan-500" : "bg-red-500",
      textClass: left >= 0 ? "text-cyan-700 dark:text-cyan-300" : "text-red-700 dark:text-red-300",
      chipClass:
        left >= 0
          ? "border-cyan-200 bg-cyan-50 dark:border-cyan-500/30 dark:bg-cyan-500/10"
          : "border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10",
    });

    const outflows = rent + emi + savingsGoal;
    const barBase = Math.max(income, outflows, 1);
    const barSegments = segments
      .filter((segment) => segment.key !== "left" || left > 0)
      .map((segment) => ({
        ...segment,
        width: Math.max((segment.amount / barBase) * 100, 2),
      }));

    return { segments, left, barSegments };
  }, [income, rent, emi, savingsGoal]);

  if (income <= 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200/80 bg-white/50 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-800/30">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Monthly money flow</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Add your monthly income below to see how rent, EMIs, and savings goals stack up.
        </p>
      </div>
    );
  }

  const barSegments = flow.barSegments;

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Monthly money flow</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">How your take-home pay gets allocated</p>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-right dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Income</p>
          <p className="tabular text-base font-semibold text-emerald-700 dark:text-emerald-300">{formatCurrency(income)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-slate-700/70 dark:bg-slate-800/40">
        <div className="flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700/80">
          {barSegments.map((segment) => (
            <div
              key={segment.key}
              className={`${segment.barClass} transition-all duration-500`}
              style={{ width: `${Math.min(segment.width, 100)}%` }}
              title={`${segment.label}: ${formatCurrency(segment.amount)}`}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          {barSegments.map((segment) => (
            <span key={segment.key} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${segment.barClass}`} />
              {segment.label}
            </span>
          ))}
        </div>
      </div>

      <div className="hidden items-stretch gap-2 md:flex">
        <div className="flex min-w-[92px] flex-col justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Income</p>
          <p className="tabular mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{formatCurrency(income)}</p>
        </div>

        {flow.segments.map((segment) => (
          <div key={segment.key} className="flex min-w-0 flex-1 items-center gap-2">
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
            <div className={`flex min-w-0 flex-1 flex-col justify-center rounded-2xl border px-3 py-3 ${segment.chipClass}`}>
              <p className={`text-[11px] font-medium uppercase tracking-wide ${segment.textClass}`}>{segment.label}</p>
              <p className={`tabular mt-1 truncate text-sm font-semibold ${segment.textClass}`}>
                {segment.key === "left" && flow.left < 0 ? "-" : ""}
                {formatCurrency(segment.amount)}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 md:hidden">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Income</p>
          <p className="tabular mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{formatCurrency(income)}</p>
        </div>
        {flow.segments.map((segment) => (
          <div key={segment.key} className={`rounded-2xl border px-3 py-3 ${segment.chipClass}`}>
            <p className={`text-[11px] font-medium uppercase tracking-wide ${segment.textClass}`}>{segment.label}</p>
            <p className={`tabular mt-1 text-sm font-semibold ${segment.textClass}`}>
              {segment.key === "left" && flow.left < 0 ? "-" : ""}
              {formatCurrency(segment.amount)}
            </p>
          </div>
        ))}
      </div>

      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${
          flow.left >= 0
            ? "border-cyan-200/80 bg-cyan-50/80 dark:border-cyan-500/30 dark:bg-cyan-500/10"
            : "border-red-200/80 bg-red-50/80 dark:border-red-500/30 dark:bg-red-500/10"
        }`}
      >
        {flow.left >= 0 ? (
          <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
        ) : (
          <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
        )}
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {flow.left >= 0 ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(flow.left)}</span> left for
              groceries, transport, and discretionary spend after fixed costs
              {savingsGoal > 0 ? " and your savings goal" : ""}.
            </>
          ) : (
            <>
              Fixed costs and savings goal exceed income by{" "}
              <span className="font-semibold text-red-700 dark:text-red-300">{formatCurrency(Math.abs(flow.left))}</span>.
              Consider adjusting rent, EMIs, or your savings target.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
