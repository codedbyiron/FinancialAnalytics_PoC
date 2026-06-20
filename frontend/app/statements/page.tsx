"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText, Clock3, Trash2, Receipt, Building2 } from "lucide-react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LoadingState } from "@/components/LoadingState";
import { PageHeader } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { StatementUpload } from "@/components/StatementUpload";
import { useRequireAuth } from "@/hooks/useAuth";
import { api, isSessionExpired, Statement } from "@/services/api";
import { clearInsightsCache } from "@/lib/insightsCache";
import { toastError, toastSuccess } from "@/lib/toast";

const fileTypeStyles: Record<string, string> = {
  pdf: "bg-red-50 text-red-600",
  csv: "bg-emerald-50 text-emerald-600",
  xlsx: "bg-blue-50 text-blue-600",
  xls: "bg-blue-50 text-blue-600",
};

export default function StatementsPage() {
  const { token, loading: authLoading } = useRequireAuth();
  const [statements, setStatements] = useState<Statement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [statementToDelete, setStatementToDelete] = useState<Statement | null>(null);

  const totalTransactions = useMemo(
    () => statements.reduce((sum, statement) => sum + statement.transaction_count, 0),
    [statements],
  );

  const loadStatements = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getStatements(token);
      setStatements(data);
      setError(null);
    } catch (err) {
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to load statements");
    }
  }, [token]);

  useEffect(() => {
    loadStatements();
  }, [loadStatements]);

  const handleReset = async () => {
    if (!token) return;

    setResetting(true);
    setError(null);
    try {
      await api.resetStatements(token);
      clearInsightsCache();
      setStatements([]);
      setShowResetDialog(false);
      toastSuccess("All statements and transactions cleared");
    } catch (err) {
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to clear statement data");
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteStatement = async () => {
    if (!token || !statementToDelete) return;

    setDeletingId(statementToDelete.id);
    setError(null);
    try {
      await api.deleteStatement(token, statementToDelete.id);
      setStatements((current) => current.filter((statement) => statement.id !== statementToDelete.id));
      toastSuccess(`Removed ${statementToDelete.file_name}`);
      setStatementToDelete(null);
    } catch (err) {
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to delete statement");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadStatement = async (statement: Statement) => {
    if (!token) return;

    setDownloadingId(statement.id);
    setError(null);
    try {
      await api.downloadStatement(token, statement.id, statement.file_name);
    } catch (err) {
      if (isSessionExpired(err)) return;
      setError(err instanceof Error ? err.message : "Failed to download statement");
    } finally {
      setDownloadingId(null);
    }
  };

  if (authLoading || !token) {
    return (
      <PageShell>
        <LoadingState label="Loading your statements..." />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:px-6">
        <PageHeader
          eyebrow="Document Center"
          title="Bank Statements"
          description="Upload PDF, CSV, or Excel statements. We extract transactions, categorize them, and detect duplicates automatically."
          action={
            <button
              type="button"
              onClick={() => setShowResetDialog(true)}
              disabled={resetting || statements.length === 0}
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
            >
              Clear all data
            </button>
          }
        />

        <StatementUpload token={token} onUploaded={loadStatements} />

        <section className="surface overflow-hidden">
          <div className="border-b border-slate-200/70 px-6 py-5 dark:border-slate-700">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="icon-chip flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/20">
                  <FileSpreadsheet className="relative z-10 h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Upload History</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {statements.length} {statements.length === 1 ? "file" : "files"} · {totalTransactions}{" "}
                    {totalTransactions === 1 ? "transaction" : "transactions"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {error && <p className="px-6 py-4 text-sm text-red-600">{error}</p>}

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {statements.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  <FileText className="h-7 w-7" />
                </div>
                <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-300">No statements yet</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Upload your first bank statement to start building your expense dashboard.
                </p>
              </div>
            ) : (
              statements.map((statement) => (
                <div
                  key={statement.id}
                  className="group flex flex-col gap-4 px-6 py-5 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <div className="icon-chip flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 text-indigo-600 ring-1 ring-slate-200/70 transition group-hover:from-indigo-500 group-hover:to-cyan-500 group-hover:text-white group-hover:ring-transparent dark:from-slate-800 dark:to-slate-700 dark:text-indigo-300 dark:ring-slate-700">
                      <FileText className="relative z-10 h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{statement.file_name}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`rounded-full px-2.5 py-1 font-medium ${
                            fileTypeStyles[statement.file_type] ?? "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {statement.file_type.toUpperCase()}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Receipt className="h-3.5 w-3.5" />
                          {statement.transaction_count}{" "}
                          {statement.transaction_count === 1 ? "transaction" : "transactions"}
                        </span>
                        {statement.bank_name && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            <Building2 className="h-3.5 w-3.5" />
                            {statement.bank_name}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3.5 w-3.5" />
                          {new Date(statement.uploaded_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                        statement.status === "processed"
                          ? "bg-emerald-100 text-emerald-700"
                          : statement.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {statement.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadStatement(statement)}
                      disabled={downloadingId === statement.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingId === statement.id ? "Downloading..." : "Download"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatementToDelete(statement)}
                      disabled={deletingId === statement.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                      {deletingId === statement.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <ConfirmDialog
          open={showResetDialog}
          title="Clear all statement data?"
          description="This permanently removes all uploaded statements and parsed transactions. You can upload your bank statement again afterwards."
          confirmLabel="Clear all data"
          cancelLabel="Keep data"
          loading={resetting}
          onConfirm={handleReset}
          onCancel={() => setShowResetDialog(false)}
        />

        <ConfirmDialog
          open={statementToDelete !== null}
          title="Delete this statement?"
          description={
            statementToDelete
              ? `Remove "${statementToDelete.file_name}" and its ${statementToDelete.transaction_count} parsed ${
                  statementToDelete.transaction_count === 1 ? "transaction" : "transactions"
                }? Other uploaded files will not be affected.`
              : ""
          }
          confirmLabel="Delete file"
          cancelLabel="Keep file"
          loading={deletingId !== null}
          onConfirm={handleDeleteStatement}
          onCancel={() => setStatementToDelete(null)}
        />
      </div>
    </PageShell>
  );
}
