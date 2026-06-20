"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Download, Loader2, Search, Tag } from "lucide-react";

import { LoadingState } from "@/components/LoadingState";
import { PageHeader } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { useRequireAuth } from "@/hooks/useAuth";
import { TRANSACTION_CATEGORIES } from "@/lib/categories";
import { clearInsightsCache } from "@/lib/insightsCache";
import { toastError, toastSuccess } from "@/lib/toast";
import { api, Transaction } from "@/services/api";

const categoryColors: Record<string, string> = {
  Food: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Travel: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Shopping: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Rent: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Utilities: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  Healthcare: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  Investment: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  Entertainment: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  Salary: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Transfer: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
  Miscellaneous: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
};

function formatAmount(amount: string, type: string) {
  const value = Number(amount);
  const formatted = `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return type === "credit" ? `+${formatted}` : `-${formatted}`;
}

export default function TransactionsPage() {
  const { token, loading: authLoading } = useRequireAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTransactions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.getTransactions(token, {
        keyword: keyword || undefined,
        category: categoryFilter || undefined,
      });
      setTransactions(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [token, keyword, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(loadTransactions, keyword ? 300 : 0);
    return () => clearTimeout(timer);
  }, [loadTransactions, keyword]);

  const handleCategoryChange = async (transaction: Transaction, category: string) => {
    if (!token || category === transaction.category) return;

    setUpdatingId(transaction.id);
    try {
      const updated = await api.updateTransactionCategory(token, transaction.id, category);
      setTransactions((current) => current.map((txn) => (txn.id === updated.id ? updated : txn)));
      clearInsightsCache();
      setError(null);
      toastSuccess(`Category updated to ${category}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update category";
      setError(message);
      toastError(message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExport = async () => {
    if (!token) return;
    setExporting(true);
    try {
      await api.exportTransactions(token);
      toastSuccess("Transactions exported to CSV");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  if (authLoading || !token) {
    return (
      <PageShell>
        <LoadingState label="Loading transactions..." />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:space-y-8 md:px-6 md:py-8">
        <PageHeader
          eyebrow="Categorize"
          title="Transactions"
          description="Tag each transaction with the right category. Better categories mean sharper charts and smarter AI advice."
          action={
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || transactions.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export CSV
            </button>
          }
        />

        <section className="surface p-4 md:p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search by description or merchant..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All categories</option>
              {TRANSACTION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </section>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <section className="surface overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading transactions...
            </div>
          ) : transactions.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              No transactions found. Upload a statement to get started.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((transaction) => {
                const isCredit = transaction.transaction_type === "credit";
                return (
                  <div
                    key={transaction.id}
                    className="flex flex-col gap-4 px-4 py-4 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between md:px-6"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {transaction.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {new Date(transaction.transaction_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        {transaction.bank_name && <span>· {transaction.bank_name}</span>}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isCredit
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                        }`}
                      >
                        {isCredit ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                        {formatAmount(transaction.amount, transaction.transaction_type)}
                      </span>

                      <div className="relative">
                        {updatingId === transaction.id && (
                          <Loader2 className="absolute -left-6 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-500" />
                        )}
                        <select
                          value={transaction.category}
                          onChange={(e) => handleCategoryChange(transaction, e.target.value)}
                          disabled={updatingId === transaction.id}
                          className={`rounded-full border-0 py-1.5 pl-3 pr-8 text-xs font-semibold outline-none ring-1 ring-inset ring-transparent focus:ring-indigo-300 ${
                            categoryColors[transaction.category] ?? categoryColors.Miscellaneous
                          }`}
                        >
                          {TRANSACTION_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                        <Tag className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-50" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
