"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Download, Loader2, Search } from "lucide-react";

import { CategorySelect } from "@/components/CategorySelect";
import { LoadingState } from "@/components/LoadingState";
import { PageHeader } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { useRequireAuth } from "@/hooks/useAuth";
import { clearInsightsCache } from "@/lib/insightsCache";
import { formatMerchantName } from "@/lib/merchants";
import { toastError, toastSuccess } from "@/lib/toast";
import { api, CategoriesResponse, isSessionExpired, Transaction } from "@/services/api";

function formatAmount(amount: string, type: string) {
  const value = Number(amount);
  const formatted = `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return type === "credit" ? `+${formatted}` : `-${formatted}`;
}

export default function TransactionsPage() {
  const { token, loading: authLoading } = useRequireAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<CategoriesResponse | null>(null);
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getCategories(token);
      setCategories(data);
    } catch (err) {
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to load categories");
    }
  }, [token]);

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
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [token, keyword, categoryFilter]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(loadTransactions, keyword ? 300 : 0);
    return () => clearTimeout(timer);
  }, [loadTransactions, keyword]);

  const handleCategoryChange = async (transaction: Transaction, category: string) => {
    if (!token || category === transaction.category) return;

    setUpdatingId(transaction.id);
    try {
      const result = await api.updateTransactionCategory(token, transaction.id, category);
      if (result.retroactive_updates > 0) {
        await loadTransactions();
      } else {
        setTransactions((current) =>
          current.map((txn) => (txn.id === result.transaction.id ? result.transaction : txn)),
        );
      }
      if (categories && !categories.all.includes(category)) {
        setCategories({
          ...categories,
          all: [...categories.all, category].sort((a, b) => a.localeCompare(b)),
        });
      }
      clearInsightsCache();
      setError(null);
      if (result.merchant_rule) {
        const merchantName = formatMerchantName(result.merchant_rule.merchant_key);
        const retroactiveNote =
          result.retroactive_updates > 0 ? ` · Updated ${result.retroactive_updates} past transaction(s)` : "";
        toastSuccess(`Learned: ${merchantName} → ${category}${retroactiveNote}`);
      } else {
        toastSuccess(`Category updated to ${category}`);
      }
    } catch (err) {
      if (isSessionExpired(err)) return;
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
      toastSuccess(`Exported ${transactions.length} transactions`);
    } catch (err) {
      if (isSessionExpired(err)) return;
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
              {categories?.all.map((category) => (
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

                      {categories ? (
                        <CategorySelect
                          token={token}
                          value={transaction.category}
                          categories={categories}
                          onChange={(category) => void handleCategoryChange(transaction, category)}
                          onCategoriesChange={setCategories}
                          disabled={updatingId === transaction.id}
                        />
                      ) : (
                        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                          {transaction.category}
                        </span>
                      )}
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
