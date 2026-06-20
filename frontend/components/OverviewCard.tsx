import { LucideIcon } from "lucide-react";

type OverviewCardProps = {
  title: string;
  value: string;
  icon: LucideIcon;
  iconGradient: string;
  hint?: string;
  trend?: {
    direction: "up" | "down" | "flat";
    label: string;
    positive?: boolean;
  };
};

export function OverviewCard({ title, value, icon: Icon, iconGradient, hint, trend }: OverviewCardProps) {
  const trendTone =
    trend?.positive === undefined
      ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
      : trend.positive
        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
        : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300";

  return (
    <div className="surface surface-interactive accent-top overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`icon-chip flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-lg ${iconGradient}`}
        >
          <Icon className="relative z-10 h-5 w-5" />
        </div>
        {trend && (
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${trendTone}`}>
            {trend.direction === "up" ? "▲" : trend.direction === "down" ? "▼" : "•"} {trend.label}
          </span>
        )}
      </div>
      <p className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
      <p className="tabular mt-1.5 text-[1.7rem] font-bold leading-tight text-slate-900 dark:text-slate-100">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}
