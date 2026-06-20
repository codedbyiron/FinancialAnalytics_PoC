"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bot, MessageSquare, Sparkles, TrendingUp } from "lucide-react";

import { ChatInterface } from "@/components/ChatInterface";
import { LoadingState } from "@/components/LoadingState";
import { PageHeader } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { useRequireAuth } from "@/hooks/useAuth";

const promptIdeas = [
  { title: "Where am I overspending?", hint: "Top categories & merchants" },
  { title: "Save ₹5k/month", hint: "Actionable cut-back plan" },
  { title: "Food delivery audit", hint: "Zomato/Swiggy breakdown" },
  { title: "Investment vs spending", hint: "LIC/SIP vs discretionary" },
];

const shareForBetterAdvice = [
  "Monthly take-home income",
  "Savings goal (e.g. ₹10k/month)",
  "Rent & EMI amounts",
  "2-3 months of statements",
];

function ChatPageContent() {
  const { token, loading } = useRequireAuth();
  const searchParams = useSearchParams();
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  useEffect(() => {
    const prompt = searchParams.get("prompt");
    if (prompt) setPendingPrompt(prompt);
  }, [searchParams]);

  if (loading || !token) {
    return (
      <PageShell>
        <LoadingState label="Starting AI assistant..." />
      </PageShell>
    );
  }

  return (
    <PageShell constrainHeight className="overflow-hidden">
      <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-6">
        <div className="shrink-0">
          <PageHeader
            eyebrow="Conversational Finance"
            title="AI Financial Assistant"
            description="Get personalized savings advice grounded in your real transactions. Share your income and goals for sharper recommendations."
            action={
              <div className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                <MessageSquare className="h-4 w-4" />
                RAG-powered answers
              </div>
            }
          />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 xl:grid-cols-[300px_1fr]">
          <aside className="chat-scroll hidden min-h-0 overflow-y-auto xl:block xl:max-h-full">
            <div className="space-y-4">
              <div className="glass-card rounded-3xl p-5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Try asking</p>
                <div className="mt-4 space-y-3">
                  {promptIdeas.map((idea) => (
                    <button
                      key={idea.title}
                      type="button"
                      onClick={() => setPendingPrompt(idea.title)}
                      className="w-full rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10"
                    >
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{idea.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{idea.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-card rounded-3xl p-5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Share for better advice</p>
                <div className="mt-3 space-y-2">
                  {shareForBetterAdvice.map((item) => (
                    <div
                      key={item}
                      className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface-gradient relative overflow-hidden rounded-3xl p-6">
                <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
                <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-indigo-500/20 blur-2xl" />
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <div className="icon-chip flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25">
                      <Bot className="relative z-10 h-4 w-4" />
                    </div>
                    <Sparkles className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-4 text-base font-semibold text-slate-900 dark:text-white">Smarter savings coaching</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Analyzes category totals, top merchants, monthly trends, and separates investments from discretionary
                    spend.
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50 px-3.5 py-1.5 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                    Powered by your statement data
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <div className="flex min-h-0 flex-1 flex-col">
            <ChatInterface pendingPrompt={pendingPrompt} onPromptHandled={() => setPendingPrompt(null)} />
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <LoadingState label="Starting AI assistant..." />
        </PageShell>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}
