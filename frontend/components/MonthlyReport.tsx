import { InsightsData } from "@/services/api";

type MonthlyReportProps = {
  userName: string;
  reportMonth: string;
  generatedAt: string;
  income: number;
  expenses: number;
  savings: number;
  monthSpend: number;
  savingsRate: number;
  categories: { category: string; amount: number }[];
  monthlyTrend: { label: string; amount: number }[];
  insights?: InsightsData | null;
};

function formatCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function MonthlyReport({
  userName,
  reportMonth,
  generatedAt,
  income,
  expenses,
  savings,
  monthSpend,
  savingsRate,
  categories,
  monthlyTrend,
  insights,
}: MonthlyReportProps) {
  const sortedCategories = [...categories].sort((a, b) => b.amount - a.amount);
  const categoryTotal = sortedCategories.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="print-report mx-auto max-w-4xl bg-white p-8 text-slate-900">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-700">FinAI Expense Tracker</p>
        <h1 className="mt-2 text-3xl font-bold">Monthly Financial Report</h1>
        <p className="mt-2 text-base text-slate-600">
          Prepared for <span className="font-semibold capitalize">{userName}</span> · {reportMonth}
        </p>
        <p className="mt-1 text-sm text-slate-500">Generated on {generatedAt}</p>
      </header>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Overview</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Total income", value: formatCurrency(income) },
            { label: "Total expenses", value: formatCurrency(expenses) },
            { label: "Net savings", value: formatCurrency(savings) },
            { label: "This month spend", value: formatCurrency(monthSpend) },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">{item.label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Savings rate: <span className="font-semibold">{savingsRate}%</span>
          {savings < 0 ? " · Spending exceeded income in this period" : ""}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Category breakdown</h2>
        <table className="mt-4 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left">
              <th className="py-2 pr-4 font-semibold">Category</th>
              <th className="py-2 pr-4 font-semibold">Amount</th>
              <th className="py-2 font-semibold">Share</th>
            </tr>
          </thead>
          <tbody>
            {sortedCategories.map((item) => (
              <tr key={item.category} className="border-b border-slate-100">
                <td className="py-2.5 pr-4">{item.category}</td>
                <td className="py-2.5 pr-4 tabular-nums">{formatCurrency(item.amount)}</td>
                <td className="py-2.5 tabular-nums">
                  {categoryTotal > 0 ? `${Math.round((item.amount / categoryTotal) * 100)}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {monthlyTrend.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Monthly spend trend</h2>
          <table className="mt-4 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-left">
                <th className="py-2 pr-4 font-semibold">Month</th>
                <th className="py-2 font-semibold">Spend</th>
              </tr>
            </thead>
            <tbody>
              {monthlyTrend.map((item) => (
                <tr key={item.label} className="border-b border-slate-100">
                  <td className="py-2.5 pr-4">{item.label}</td>
                  <td className="py-2.5 tabular-nums">{formatCurrency(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {insights && (
        <section className="mt-8 break-inside-avoid">
          <h2 className="text-lg font-semibold text-slate-900">AI insights</h2>
          <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
            {insights.spending_summary}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { title: "Top categories", items: insights.top_expense_categories },
              { title: "Save more", items: insights.savings_suggestions },
              { title: "Watch list", items: insights.unusual_spending },
            ].map((block) => (
              <div key={block.title} className="rounded-lg border border-slate-200 p-3">
                <h3 className="text-sm font-semibold text-slate-900">{block.title}</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {block.items.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500">
        This report is generated from uploaded bank statements in FinAI Expense Tracker. Figures reflect parsed
        transaction data and manual categorization.
      </footer>
    </div>
  );
}
