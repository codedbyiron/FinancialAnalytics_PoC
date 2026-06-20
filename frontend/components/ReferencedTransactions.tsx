import { ArrowDownRight, ArrowUpRight, Building2 } from "lucide-react";

import { Transaction } from "@/services/api";

type ReferencedTransactionsProps = {
  transactions: Transaction[];
};

function formatAmount(amount: string, type: string) {
  const value = Number(amount);
  const formatted = `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return type === "credit" ? `+${formatted}` : `-${formatted}`;
}

function shortenDescription(description: string) {
  const cleaned = description.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 72) return cleaned;
  return `${cleaned.slice(0, 69)}...`;
}

export function ReferencedTransactions({ transactions }: ReferencedTransactionsProps) {
  if (transactions.length === 0) return null;

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        Related transactions ({transactions.length})
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {transactions.map((transaction) => {
          const isCredit = transaction.transaction_type === "credit";
          return (
            <div
              key={transaction.id}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-900/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {shortenDescription(transaction.description)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(transaction.transaction_date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isCredit
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                  }`}
                >
                  {isCredit ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                  {formatAmount(transaction.amount, transaction.transaction_type)}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {transaction.bank_name && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Building2 className="h-3 w-3" />
                    {transaction.bank_name}
                  </span>
                )}
                {transaction.counterparty_bank && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                    To {transaction.counterparty_bank}
                  </span>
                )}
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                  {transaction.category}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
