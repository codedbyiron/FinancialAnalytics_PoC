"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Circle, Loader2 } from "lucide-react";

import { LoadingState } from "@/components/LoadingState";
import { PageShell } from "@/components/PageShell";
import { useRequireAuth } from "@/hooks/useAuth";
import { getStepCompletion, ONBOARDING_STEPS } from "@/lib/onboarding";
import { toastSuccess } from "@/lib/toast";
import { api, OnboardingStatus } from "@/services/api";

export default function OnboardingPage() {
  const { token, loading: authLoading } = useRequireAuth();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = async () => {
    if (!token) return;
    try {
      const data = await api.getOnboardingStatus(token);
      setStatus(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [token]);

  useEffect(() => {
    if (status?.is_complete) {
      toastSuccess("Setup complete! Welcome to FinAI Tracker.");
    }
  }, [status?.is_complete]);

  if (authLoading || !token) {
    return (
      <PageShell>
        <LoadingState label="Loading onboarding..." />
      </PageShell>
    );
  }

  if (loading || !status) {
    return (
      <PageShell>
        <LoadingState label="Preparing your setup guide..." />
      </PageShell>
    );
  }

  if (status.is_complete) {
    return (
      <PageShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center md:px-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-3xl font-bold text-slate-900 dark:text-white">You&apos;re all set!</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Your profile, statements, and transactions are ready. Head to your dashboard.
          </p>
          <Link
            href="/dashboard"
            className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20"
          >
            Go to dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageShell>
    );
  }

  const completion = getStepCompletion(status);

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 md:px-6 md:py-12">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Welcome</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">Let&apos;s get you set up</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Complete these {status.total_steps} steps to unlock the full power of FinAI Tracker.
          </p>
          <div className="mx-auto mt-6 max-w-md">
            <div className="mb-2 flex justify-between text-xs font-medium text-slate-500">
              <span>Progress</span>
              <span>
                {status.steps_completed} of {status.total_steps}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all"
                style={{ width: `${(status.steps_completed / status.total_steps) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {ONBOARDING_STEPS.map((step, index) => {
            const done = completion[step.id as keyof typeof completion];
            return (
              <div
                key={step.id}
                className={`surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${
                  done ? "opacity-80" : ""
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      done
                        ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Step {index + 1}</p>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{step.description}</p>
                  </div>
                </div>
                {!done && (
                  <Link
                    href={step.href}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                  >
                    {step.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={loadStatus}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-700 dark:hover:text-slate-300"
          >
            <Loader2 className="h-4 w-4" />
            Refresh progress
          </button>
          <p className="mt-3">
            <Link href="/dashboard" className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">
              Skip for now →
            </Link>
          </p>
        </div>
      </div>
    </PageShell>
  );
}
