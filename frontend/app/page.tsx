"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  FileText,
  Shield,
  Sparkles,
  Tag,
  Upload,
  Wallet,
} from "lucide-react";

import { PublicHeader } from "@/components/PublicHeader";
import { useAuth } from "@/hooks/useAuth";

const features = [
  {
    icon: Upload,
    title: "Upload any statement",
    description: "PDF, CSV, or Excel from HDFC, ICICI, SBI, IndusInd, and more. Password-protected PDFs supported.",
  },
  {
    icon: Tag,
    title: "Auto-categorize spending",
    description: "AI and rule-based tagging for Food, Travel, Rent, Investment, and more. Fix any tag in one click.",
  },
  {
    icon: BarChart3,
    title: "Visualize cash flow",
    description: "Monthly trends, category breakdowns, and income vs expense charts — all from your real data.",
  },
  {
    icon: Bot,
    title: "AI financial coach",
    description: "Ask how to save more, where you overspend, or whether you can afford a purchase — grounded in your transactions.",
  },
];

const steps = [
  { icon: FileText, label: "Upload statement" },
  { icon: Sparkles, label: "Auto-categorize" },
  { icon: BarChart3, label: "See insights" },
  { icon: Bot, label: "Get AI advice" },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (!loading && user) {
    router.replace("/dashboard");
    return null;
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 via-white to-indigo-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/20">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden px-4 py-16 md:px-6 md:py-24">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-powered personal finance
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 dark:text-white md:text-6xl">
              Understand every rupee you spend
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400 md:text-lg">
              Upload your bank statement, get automatic categorization, beautiful spending charts, and an AI assistant
              that knows your real transactions.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-95"
              >
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Your data stays private · Encrypted storage · Export anytime
            </p>
          </div>
        </section>

        <section className="border-y border-slate-200/70 bg-white/60 px-4 py-10 dark:border-slate-800 dark:bg-slate-900/40 md:px-6">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-6 md:gap-10">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{step.label}</span>
                  {index < steps.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 text-slate-300 md:block" />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="px-4 py-16 md:px-6 md:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Everything you need to take control</h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">Built for Indian bank statements and real savings goals.</p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="surface p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="px-4 pb-8 md:px-6">
          <div className="surface-gradient mx-auto max-w-4xl overflow-hidden p-8 text-center md:p-12">
            <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
            <div className="relative">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg">
                <Wallet className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">Ready to track smarter?</h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-slate-600 dark:text-slate-400">
                Create a free account, upload your first statement, and see your spending clearly in minutes.
              </p>
              <Link
                href="/signup"
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
              >
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 px-4 py-8 dark:border-slate-800 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400 sm:flex-row">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span>Your financial data is private and encrypted</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-slate-700 dark:hover:text-slate-200">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-slate-700 dark:hover:text-slate-200">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
