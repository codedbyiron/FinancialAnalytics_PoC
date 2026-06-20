"use client";

import { useRef, useState } from "react";
import { CheckCircle2, CloudUpload, Eye, EyeOff, FileSpreadsheet, FileText, KeyRound, Loader2, Upload } from "lucide-react";

import { api } from "@/services/api";
import { clearInsightsCache } from "@/lib/insightsCache";
import { toastError, toastSuccess } from "@/lib/toast";

type StatementUploadProps = {
  token: string;
  onUploaded: () => void;
};

const supportedFormats = [
  { label: "PDF", icon: FileText, color: "text-red-500" },
  { label: "CSV", icon: FileSpreadsheet, color: "text-emerald-500" },
  { label: "Excel", icon: FileSpreadsheet, color: "text-blue-500" },
];

export function StatementUpload({ token, onUploaded }: StatementUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pdfPassword, setPdfPassword] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPdfPassword, setShowPdfPassword] = useState(false);
  const isPdf = file?.name.toLowerCase().endsWith(".pdf");

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await api.uploadStatement(token, file, isPdf && pdfPassword ? pdfPassword : undefined);
      setSuccess(`Successfully processed ${result.file_name}`);
      toastSuccess(`Processed ${result.transaction_count} transactions from ${result.file_name}`);
      setFile(null);
      setPdfPassword("");
      clearInsightsCache();
      onUploaded();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      setError(message);
      toastError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (selected: File | null) => {
    setFile(selected);
    setPdfPassword("");
    setShowPdfPassword(false);
    setError(null);
    setSuccess(null);
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) handleFileSelect(dropped);
  };

  return (
    <div className="surface overflow-hidden p-6 md:p-8">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <CloudUpload className="h-3.5 w-3.5" />
            Smart import
          </div>
          <h3 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100">Upload Bank Statement</h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            Drag and drop your statement file. We&apos;ll parse transactions, categorize spending, and remove duplicates.
            Password-protected PDFs are supported — enter the password below before uploading.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {supportedFormats.map((format) => {
              const Icon = format.icon;
              return (
                <span
                  key={format.label}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Icon className={`h-3.5 w-3.5 ${format.color}`} />
                  {format.label}
                </span>
              );
            })}
          </div>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex min-h-44 w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-8 text-center transition lg:max-w-md ${
            dragOver
              ? "border-indigo-400 bg-indigo-50/80 dark:bg-indigo-500/10"
              : "border-slate-300 bg-gradient-to-br from-slate-50 to-indigo-50/40 hover:border-indigo-300 dark:border-slate-600 dark:from-slate-800 dark:to-indigo-950/40 dark:hover:border-indigo-500"
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md dark:bg-slate-800">
            <Upload className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {file ? file.name : "Drop your statement here"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">or click to browse · max 10MB</p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.csv,.xlsx,.xls"
            className="hidden"
            onChange={(event) => handleFileSelect(event.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {isPdf && (
        <div className="mt-4">
          <label htmlFor="pdf-password" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            PDF password (if required)
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="pdf-password"
              type={showPdfPassword ? "text" : "password"}
              value={pdfPassword}
              onChange={(event) => setPdfPassword(event.target.value)}
              placeholder="e.g. DOB (DDMMYYYY) or customer ID"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-11 pr-11 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => setShowPdfPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
              aria-label={showPdfPassword ? "Hide PDF password" : "Show PDF password"}
            >
              {showPdfPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Many banks lock PDF statements. The password is not stored — only used to read the file.
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">Secure upload to encrypted storage with signed download links.</p>
        <button
          onClick={handleUpload}
          disabled={!file || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CloudUpload className="h-4 w-4" />
              Upload & Process
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}
    </div>
  );
}
