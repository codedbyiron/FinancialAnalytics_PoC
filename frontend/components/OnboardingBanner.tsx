"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, X } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { dismissOnboarding, getStepCompletion, isOnboardingDismissed, ONBOARDING_STEPS } from "@/lib/onboarding";
import { api, OnboardingStatus } from "@/services/api";

export function OnboardingBanner() {
  const { token } = useAuth();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    setHidden(isOnboardingDismissed());
  }, []);

  useEffect(() => {
    if (!token || hidden) return;

    api
      .getOnboardingStatus(token)
      .then((data) => {
        if (data.is_complete) {
          setStatus(null);
        } else {
          setStatus(data);
        }
      })
      .catch(() => setStatus(null));
  }, [token, hidden]);

  if (!status || status.is_complete) return null;

  const completion = getStepCompletion(status);
  const nextStep = ONBOARDING_STEPS.find((step) => !completion[step.id as keyof typeof completion]);

  const handleDismiss = () => {
    dismissOnboarding();
    setHidden(true);
  };

  return (
    <section className="surface-gradient overflow-hidden p-5 md:p-6">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Setup {status.steps_completed}/{status.total_steps}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                {nextStep ? nextStep.title : "Almost done"}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {nextStep?.description ?? "Finish setup to get the best AI recommendations."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Dismiss setup banner"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {ONBOARDING_STEPS.map((step) => {
              const done = completion[step.id as keyof typeof completion];
              return (
                <span
                  key={step.id}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                    done
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                  {step.title.replace("Complete your ", "").replace("Upload a ", "").replace("Review your ", "")}
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {nextStep && (
            <Link
              href={nextStep.href}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              {nextStep.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            View all steps
          </Link>
        </div>
      </div>
    </section>
  );
}
