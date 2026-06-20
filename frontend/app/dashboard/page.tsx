"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  FileUp,
  Lightbulb,
  PiggyBank,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  CategoryPieChart,
  IncomeExpenseChart,
  MonthlyTrendChart,
} from "@/charts/DashboardCharts";
import { ChartCard } from "@/components/ChartCard";
import { LoadingState } from "@/components/LoadingState";
import { OnboardingBanner } from "@/components/OnboardingBanner";
import { OverviewCard } from "@/components/OverviewCard";
import { PageShell } from "@/components/PageShell";
import { useRequireAuth } from "@/hooks/useAuth";
import { api, DashboardData, InsightsData } from "@/services/api";
import {
  buildInsightsFingerprint,
  readInsightsCache,
  writeInsightsCache,
} from "@/lib/insightsCache";

function formatCurrency(value: string | number) {
  const amount = typeof value === "string" ? Number(value) : value;
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatMonthLabel(month: string) {
  const [year, monthNum] = month.split("-");
  if (!year || !monthNum) return month;
  const date = new Date(Number(year), Number(monthNum) - 1);
  return date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

export default function DashboardPage() {
  const { token, user, loading: authLoading } = useRequireAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    api
      .getDashboard(token)
      .then((dashboardData) => {
        if (cancelled) return;

        setDashboard(dashboardData);
        setError(null);

        if (Number(dashboardData.overview.total_income) === 0 && Number(dashboardData.overview.total_expenses) === 0) {
          return;
        }

        const fingerprint = buildInsightsFingerprint(
          dashboardData.overview.total_income,
          dashboardData.overview.total_expenses,
          dashboardData.category_wise_spend.length,
        );
        const cachedInsights = readInsightsCache(fingerprint);
        if (cachedInsights) {
          setInsights(cachedInsights);
          return;
        }

        setInsightsLoading(true);
        api
          .getInsights(token)
          .then((insightsData) => {
            if (cancelled) return;
            setInsights(insightsData);
            writeInsightsCache(fingerprint, insightsData);
          })
          .catch(() => {
            if (!cancelled) setInsights(null);
          })
          .finally(() => {
            if (!cancelled) setInsightsLoading(false);
          });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const metrics = useMemo(() => {
    if (!dashboard) return null;

    const income = Number(dashboard.overview.total_income);
    const expenses = Number(dashboard.overview.total_expenses);
    const savings = Number(dashboard.overview.savings);
    const monthSpend = Number(dashboard.overview.current_month_spend);
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

    return { income, expenses, savings, monthSpend, savingsRate };
  }, [dashboard]);

  if (authLoading || !token) {
    return (
      <PageShell>
        <LoadingState label="Preparing your financial overview..." />
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell>
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        </div>
      </PageShell>
    );
  }

  if (!dashboard || !metrics) {
    return (
      <PageShell>
        <LoadingState label="Loading your dashboard..." />
      </PageShell>
    );
  }

  const monthlyTrend = dashboard.monthly_spend_trend.map((item) => ({
    month: item.month,
    label: formatMonthLabel(item.month),
    amount: Number(item.amount),
  }));
  const categoryData = dashboard.category_wise_spend.map((item) => ({
    category: item.category,
    amount: Number(item.amount),
  }));
  const incomeExpense = dashboard.income_vs_expense.map((item) => ({
    month: formatMonthLabel(item.month),
    income: Number(item.income),
    expense: Number(item.expense),
  }));

  const hasData = metrics.income > 0 || metrics.expenses > 0;
  const displayName =
    user?.full_name?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "there";

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:space-y-8 md:px-6 md:py-8">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {getGreeting()}, <span className="capitalize text-slate-700 dark:text-slate-300">{displayName}</span>
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 md:text-4xl">
              Financial dashboard
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              A clear snapshot of cash flow, spending habits, and AI-generated recommendations.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/statements"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              <FileUp className="h-4 w-4" />
              Upload statement
            </Link>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              Tag transactions
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              <Bot className="h-4 w-4" />
              Ask AI
            </Link>
          </div>
        </header>

        <OnboardingBanner />

        {!hasData ? (
          <section className="surface overflow-hidden p-10 text-center">
            <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
            <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30">
              <Wallet className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-slate-900 dark:text-slate-100">Start with your first statement</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Upload a bank PDF, CSV, or Excel file to unlock spending charts, category insights, and AI recommendations.
            </p>
            <Link
              href="/statements"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              <FileUp className="h-4 w-4" />
              Go to statements
            </Link>
          </section>
        ) : (
          <section className="surface-gradient overflow-hidden p-6 md:p-8">
            <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Net savings</p>
                <p className="tabular mt-2 bg-gradient-to-br from-slate-900 via-indigo-700 to-cyan-600 bg-clip-text text-5xl font-bold tracking-tight text-transparent dark:from-white dark:via-indigo-200 dark:to-cyan-200 md:text-6xl">
                  {formatCurrency(metrics.savings)}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 backdrop-blur dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                  {metrics.savings >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                  )}
                  {metrics.savings >= 0 ? `${metrics.savingsRate}% savings rate` : "Spending exceeds income"}
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-3 sm:max-w-md">
                {[
                  { label: "Income", value: formatCurrency(metrics.income), tone: "text-emerald-600 dark:text-emerald-400" },
                  { label: "Expenses", value: formatCurrency(metrics.expenses), tone: "text-rose-600 dark:text-rose-400" },
                  { label: "This month", value: formatCurrency(metrics.monthSpend), tone: "text-slate-900 dark:text-slate-100" },
                  { label: "Categories", value: String(categoryData.length), tone: "text-slate-900 dark:text-slate-100" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 backdrop-blur dark:border-slate-700/70 dark:bg-slate-800/50"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                    <p className={`tabular mt-1 text-base font-semibold ${item.tone}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <OverviewCard
            title="Income"
            value={formatCurrency(metrics.income)}
            icon={ArrowUpRight}
            iconGradient="bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/30"
            hint="Total credited"
          />
          <OverviewCard
            title="Expenses"
            value={formatCurrency(metrics.expenses)}
            icon={ArrowDownRight}
            iconGradient="bg-gradient-to-br from-rose-500 to-orange-500 shadow-rose-500/30"
            hint="Total debited"
          />
          <OverviewCard
            title="Savings"
            value={formatCurrency(metrics.savings)}
            icon={PiggyBank}
            iconGradient="bg-gradient-to-br from-indigo-500 to-violet-500 shadow-indigo-500/30"
            hint="Income minus expenses"
            trend={{
              direction: metrics.savings >= 0 ? "up" : "down",
              label: `${metrics.savingsRate}%`,
              positive: metrics.savings >= 0,
            }}
          />
          <OverviewCard
            title="This month"
            value={formatCurrency(metrics.monthSpend)}
            icon={Wallet}
            iconGradient="bg-gradient-to-br from-amber-500 to-yellow-500 shadow-amber-500/30"
            hint="Current month spend"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-5">
          <ChartCard
            title="Monthly spend"
            description="How your spending changes over time"
            icon={TrendingUp}
            className="lg:col-span-3"
          >
            <MonthlyTrendChart data={monthlyTrend} />
          </ChartCard>
          <ChartCard
            title="By category"
            description="Where your money goes"
            icon={Wallet}
            className="lg:col-span-2"
          >
            <CategoryPieChart data={categoryData} />
          </ChartCard>
        </section>

        <ChartCard title="Income vs expense" description="Monthly inflow and outflow comparison" icon={TrendingUp}>
          <IncomeExpenseChart data={incomeExpense} />
        </ChartCard>

        {(insightsLoading || insights) && (
          <section className="surface-gradient overflow-hidden p-6 md:p-8">
            <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-indigo-500/15 blur-3xl" />
            <div className="relative">
              <div className="flex items-start gap-4">
                <div className="icon-chip flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/30">
                  <Sparkles className="relative z-10 h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">AI insights</h2>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      Beta
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Personalized takeaways from your transaction history
                  </p>
                </div>
              </div>

              {insightsLoading && !insights ? (
                <div className="mt-6 space-y-4">
                  <div className="h-20 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-700/50" />
                  <div className="grid gap-4 md:grid-cols-3">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="h-36 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-700/50" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Generating AI insights...</p>
                </div>
              ) : insights ? (
                <>
                  <p className="mt-6 rounded-2xl border border-slate-200/70 bg-white/70 p-4 text-sm leading-7 text-slate-700 backdrop-blur dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                    {insights.spending_summary}
                  </p>

                  <div className="mt-6 grid gap-4 md:grid-cols-3">
                    {[
                      { title: "Top categories", items: insights.top_expense_categories, icon: TrendingUp, tone: "from-indigo-500 to-violet-500" },
                      { title: "Save more", items: insights.savings_suggestions, icon: Lightbulb, tone: "from-emerald-500 to-teal-500" },
                      { title: "Watch list", items: insights.unusual_spending, icon: ArrowDownRight, tone: "from-amber-500 to-orange-500" },
                    ].map((block) => {
                      const Icon = block.icon;
                      return (
                        <div key={block.title} className="surface p-4">
                          <div className="flex items-center gap-2.5">
                            <div className={`icon-chip flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${block.tone} text-white shadow-sm`}>
                              <Icon className="relative z-10 h-4 w-4" />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{block.title}</h3>
                          </div>
                          <ul className="mt-3 space-y-2">
                            {block.items.map((item) => (
                              <li
                                key={item}
                                className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/80 dark:text-slate-300"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  );
}
