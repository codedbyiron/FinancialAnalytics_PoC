"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  Lightbulb,
  LucideIcon,
  Sparkles,
  TrendingDown,
} from "lucide-react";

import { InsightsData } from "@/services/api";

type InsightCardsProps = {
  insights: InsightsData;
};

type InsightCardConfig = {
  key: string;
  title: string;
  subtitle: string;
  items: string[];
  icon: LucideIcon;
  tone: string;
  border: string;
  chatPrompt?: string;
};

function splitSummary(summary: string) {
  return summary
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function InsightCards({ insights }: InsightCardsProps) {
  const summaryPoints = splitSummary(insights.spending_summary);

  const cards: InsightCardConfig[] = [
    {
      key: "leak",
      title: "Spending leaks",
      subtitle: "Unusual or rising expenses to review",
      items: insights.unusual_spending,
      icon: AlertTriangle,
      tone: "from-rose-500 to-orange-500",
      border: "border-rose-200 dark:border-rose-500/30",
      chatPrompt: "Where am I overspending this month?",
    },
    {
      key: "win",
      title: "Wins & opportunities",
      subtitle: "What's working and where you can save",
      items: insights.savings_suggestions,
      icon: Lightbulb,
      tone: "from-emerald-500 to-teal-500",
      border: "border-emerald-200 dark:border-emerald-500/30",
      chatPrompt: "How can I save more based on my spending?",
    },
    {
      key: "top",
      title: "Top categories",
      subtitle: "Where most of your money went",
      items: insights.top_expense_categories,
      icon: TrendingDown,
      tone: "from-indigo-500 to-violet-500",
      border: "border-indigo-200 dark:border-indigo-500/30",
      chatPrompt: "Break down my top spending categories",
    },
  ];

  return (
    <div className="mt-6 space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {summaryPoints.map((point, index) => (
          <article
            key={`${point}-${index}`}
            className="surface border border-indigo-200/70 bg-indigo-50/40 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10 md:col-span-2 xl:col-span-1"
          >
            <div className="flex items-start gap-3">
              <div className="icon-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
                <Sparkles className="relative z-10 h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                  {index === 0 ? "Summary" : "Insight"}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{point}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.key} className={`surface border p-4 ${card.border}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`icon-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.tone} text-white shadow-sm`}
                  >
                    <Icon className="relative z-10 h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{card.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{card.subtitle}</p>
                  </div>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {card.items.length > 0 ? (
                  card.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2.5 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200"
                    >
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                    Nothing flagged yet
                  </li>
                )}
              </ul>

              {card.chatPrompt && (
                <Link
                  href={`/chat?prompt=${encodeURIComponent(card.chatPrompt)}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  Ask AI about this
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
