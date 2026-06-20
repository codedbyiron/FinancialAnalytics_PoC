"use client";

import Link from "next/link";
import { ReactNode } from "react";
import {
  BarChart3,
  Bot,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";

import { ThemeToggle } from "@/components/ThemeToggle";

type AuthLayoutProps = {
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

const highlights = [
  { icon: Zap, title: "Auto-parse statements", desc: "PDF, CSV & Excel" },
  { icon: Bot, title: "AI categorization", desc: "Smart merchant tagging" },
  { icon: BarChart3, title: "Live dashboards", desc: "Income, spend & savings" },
];

export function AuthLayout({ mode, title, subtitle, children, footer }: AuthLayoutProps) {
  const isLogin = mode === "login";

  return (
    <main
      className={`auth-page w-full ${isLogin ? "fixed inset-0 h-dvh overflow-hidden" : "min-h-dvh"}`}
    >
      <div className="grid h-full lg:grid-cols-[1.05fr_0.95fr]">
        <section className="auth-brand-panel relative hidden min-h-0 overflow-hidden lg:flex lg:flex-col lg:justify-between">
          <div className="auth-grid-pattern absolute inset-0 opacity-30" />
          <div className="absolute -left-16 top-24 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="absolute bottom-16 right-10 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl" />

          <div className="relative z-10 p-8 xl:p-12">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 shadow-lg backdrop-blur">
                <Wallet className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">FinAI Tracker</p>
                <p className="text-xs text-indigo-100">Expense intelligence platform</p>
              </div>
            </Link>

            <div className="mt-10 max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                AI-powered finance
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
                Understand every rupee you spend.
              </h1>
              <p className="mt-4 text-sm leading-6 text-indigo-100/90">
                Upload statements, categorize spending, and get AI-powered savings advice.
              </p>
            </div>

            <div className="mt-8 grid gap-2.5">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                      <Icon className="h-4 w-4 text-cyan-200" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="text-xs text-indigo-100/80">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 px-8 pb-8 xl:px-12">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-indigo-100">This month overview</p>
                <TrendingUp className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-1 text-2xl font-bold text-white">₹42,800</p>
              <p className="text-xs text-emerald-200">+12% savings vs last month</p>
            </div>
          </div>
        </section>

        <section className="relative flex h-full min-h-0 flex-col overflow-hidden">
          <div className={`flex shrink-0 items-center justify-between px-5 sm:px-6 lg:justify-end lg:px-8 ${isLogin ? "py-3 sm:py-4" : "py-4"}`}>
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white">
                <Wallet className="h-4 w-4" />
              </div>
              <span className="font-bold text-slate-900 dark:text-white">FinAI Tracker</span>
            </Link>
            <ThemeToggle />
          </div>

          <div
            className={`flex min-h-0 flex-1 items-center justify-center px-5 sm:px-6 lg:px-10 ${
              isLogin ? "overflow-hidden py-2" : "overflow-y-auto py-4"
            }`}
          >
            <div className={`w-full max-w-[400px] ${isLogin ? "my-auto" : ""}`}>
              <div className={`auth-form-card rounded-[1.75rem] ${isLogin ? "p-5 sm:p-6 lg:p-7" : "p-7 sm:p-8"}`}>
                <div className={`text-center lg:text-left ${isLogin ? "mb-4 sm:mb-5" : "mb-6"}`}>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
                    {isLogin ? "Sign in" : "Get started"}
                  </p>
                  <h2 className={`mt-1.5 font-bold tracking-tight text-slate-900 dark:text-white sm:mt-2 ${isLogin ? "text-xl sm:text-2xl" : "text-3xl"}`}>
                    {title}
                  </h2>
                  <p className={`mt-1 text-slate-600 dark:text-slate-400 ${isLogin ? "text-xs leading-5" : "text-sm leading-6"}`}>
                    {subtitle}
                  </p>
                </div>

                {children}

                <div className={`border-t border-slate-200/80 dark:border-slate-700 ${isLogin ? "mt-4 pt-3 sm:mt-5 sm:pt-4" : "mt-6 pt-5"}`}>
                  {footer}
                </div>
              </div>

              <div className={`flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400 ${isLogin ? "mt-2 sm:mt-3" : "mt-5"}`}>
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Encrypted & never shared</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
