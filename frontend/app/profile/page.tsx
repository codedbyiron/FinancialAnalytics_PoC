"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Circle,
  CreditCard,
  Home,
  IndianRupee,
  Loader2,
  Mail,
  PiggyBank,
  Save,
  Sparkles,
  Target,
  Trash2,
  User,
} from "lucide-react";

import { DateOfBirthField } from "@/components/DateOfBirthField";
import { LoadingState } from "@/components/LoadingState";
import { MoneyFlowDiagram } from "@/components/MoneyFlowDiagram";
import { PageHeader } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { useAuth, useRequireAuth } from "@/hooks/useAuth";
import { clearInsightsCache } from "@/lib/insightsCache";
import { validateDateOfBirth } from "@/lib/dateOfBirth";
import { formatMerchantName } from "@/lib/merchants";
import { toastError, toastSuccess } from "@/lib/toast";
import { api, isSessionExpired, MerchantRule, ProfileUpdate } from "@/services/api";

function formatCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function getInitials(name: string, email: string) {
  const source = name.trim() || email;
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

const financialFields = [
  {
    key: "monthlyIncome" as const,
    label: "Monthly income",
    hint: "Take-home salary after tax",
    icon: IndianRupee,
    gradient: "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/30",
  },
  {
    key: "savingsGoal" as const,
    label: "Savings goal",
    hint: "How much you want to save monthly",
    icon: Target,
    gradient: "bg-gradient-to-br from-indigo-500 to-violet-500 shadow-indigo-500/30",
  },
  {
    key: "monthlyRent" as const,
    label: "Monthly rent",
    hint: "Housing or accommodation cost",
    icon: Home,
    gradient: "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/30",
  },
  {
    key: "monthlyEmi" as const,
    label: "Monthly EMIs",
    hint: "Loans, car, personal EMIs",
    icon: CreditCard,
    gradient: "bg-gradient-to-br from-rose-500 to-pink-500 shadow-rose-500/30",
  },
];

type FormState = {
  fullName: string;
  dateOfBirth: string;
  monthlyIncome: string;
  savingsGoal: string;
  monthlyRent: string;
  monthlyEmi: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20";

export default function ProfilePage() {
  const { token, loading: authLoading, user } = useAuth();
  useRequireAuth();

  const [form, setForm] = useState<FormState>({
    fullName: "",
    dateOfBirth: "",
    monthlyIncome: "",
    savingsGoal: "",
    monthlyRent: "",
    monthlyEmi: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dobError, setDobError] = useState<string | null>(null);
  const [merchantRules, setMerchantRules] = useState<MerchantRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [deletingRuleId, setDeletingRuleId] = useState<number | null>(null);

  useEffect(() => {
    if (!token) return;

    api
      .getProfile(token)
      .then((profile) => {
        setForm({
          fullName: profile.full_name ?? "",
          dateOfBirth: profile.date_of_birth ?? "",
          monthlyIncome: profile.monthly_income ?? "",
          savingsGoal: profile.monthly_savings_goal ?? "",
          monthlyRent: profile.monthly_rent ?? "",
          monthlyEmi: profile.monthly_emi ?? "",
        });
      })
      .catch((err) => {
        if (isSessionExpired(err)) return;
        setError(err instanceof Error ? err.message : "Failed to load profile");
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;

    api
      .getMerchantRules(token)
      .then(setMerchantRules)
      .catch(() => setMerchantRules([]))
      .finally(() => setRulesLoading(false));
  }, [token]);

  const handleDeleteMerchantRule = async (ruleId: number) => {
    if (!token) return;

    setDeletingRuleId(ruleId);
    try {
      await api.deleteMerchantRule(token, ruleId);
      setMerchantRules((current) => current.filter((rule) => rule.id !== ruleId));
      toastSuccess("Merchant rule removed");
    } catch (err) {
      if (isSessionExpired(err)) return;
      toastError(err instanceof Error ? err.message : "Failed to remove merchant rule");
    } finally {
      setDeletingRuleId(null);
    }
  };

  const numbers = useMemo(
    () => ({
      income: Number(form.monthlyIncome) || 0,
      savingsGoal: Number(form.savingsGoal) || 0,
      rent: Number(form.monthlyRent) || 0,
      emi: Number(form.monthlyEmi) || 0,
    }),
    [form],
  );

  const fixedCosts = numbers.rent + numbers.emi;
  const roomToSave = Math.max(numbers.income - fixedCosts, 0);
  const savingsGap = roomToSave - numbers.savingsGoal;

  const completionItems = useMemo(
    () => [
      { label: "Full name", done: Boolean(form.fullName.trim()) },
      { label: "Date of birth", done: Boolean(form.dateOfBirth) },
      { label: "Monthly income", done: Boolean(form.monthlyIncome) },
      { label: "Savings goal", done: Boolean(form.savingsGoal) },
      { label: "Rent or EMIs", done: Boolean(form.monthlyRent || form.monthlyEmi) },
    ],
    [form],
  );

  const completedCount = completionItems.filter((item) => item.done).length;
  const completionPercent = Math.round((completedCount / completionItems.length) * 100);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;

    setSaving(true);
    setError(null);

    const nextDobError = validateDateOfBirth(form.dateOfBirth);
    setDobError(nextDobError);
    if (nextDobError) {
      setSaving(false);
      toastError(nextDobError);
      return;
    }

    const payload: ProfileUpdate = {
      full_name: form.fullName.trim() || null,
      date_of_birth: form.dateOfBirth || null,
      monthly_income: form.monthlyIncome ? Number(form.monthlyIncome) : null,
      monthly_savings_goal: form.savingsGoal ? Number(form.savingsGoal) : null,
      monthly_rent: form.monthlyRent ? Number(form.monthlyRent) : null,
      monthly_emi: form.monthlyEmi ? Number(form.monthlyEmi) : null,
    };

    try {
      const updated = await api.updateProfile(token, payload);
      setForm({
        fullName: updated.full_name ?? "",
        dateOfBirth: updated.date_of_birth ?? "",
        monthlyIncome: updated.monthly_income ?? "",
        savingsGoal: updated.monthly_savings_goal ?? "",
        monthlyRent: updated.monthly_rent ?? "",
        monthlyEmi: updated.monthly_emi ?? "",
      });
      clearInsightsCache();
      toastSuccess("Profile saved — AI advice updated");
    } catch (err) {
      if (isSessionExpired(err)) return;
      const message = err instanceof Error ? err.message : "Failed to save profile";
      setError(message);
      toastError(message);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !token) {
    return (
      <PageShell>
        <LoadingState label="Loading profile..." />
      </PageShell>
    );
  }

  if (loading) {
    return (
      <PageShell>
        <LoadingState label="Loading your profile..." />
      </PageShell>
    );
  }

  const displayName = form.fullName.trim() || user?.email?.split("@")[0] || "Your profile";
  const initials = getInitials(form.fullName, user?.email ?? "U");

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-36 md:space-y-8 md:px-6 md:py-8 md:pb-28">
        <PageHeader
          eyebrow="Personalize"
          title="Your profile"
          description="Help the AI assistant understand your income, fixed costs, and savings goals for sharper advice."
        />

        <section className="surface-gradient overflow-hidden p-6 md:p-8">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-xl font-bold text-white shadow-lg shadow-indigo-500/30">
                {initials}
              </div>
              <div>
                <h2 className="text-2xl font-semibold capitalize text-slate-900 dark:text-white">{displayName}</h2>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <Mail className="h-4 w-4" />
                  {user?.email}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {completionPercent}% complete for AI coaching
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-6">
            <div className="mb-2 flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Profile completeness</span>
              <span>
                {completedCount}/{completionItems.length} fields
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </section>

        <section className="surface p-6 md:p-8">
          <MoneyFlowDiagram
            income={numbers.income}
            rent={numbers.rent}
            emi={numbers.emi}
            savingsGoal={numbers.savingsGoal}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
          <aside className="space-y-4">
            <div className="surface p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Completion checklist</h3>
              <ul className="mt-4 space-y-3">
                {completionItems.map((item) => (
                  <li key={item.label} className="flex items-center gap-3 text-sm">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <span className={item.done ? "text-slate-700 dark:text-slate-300" : "text-slate-500 dark:text-slate-400"}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Learned merchants</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                When you tag a transaction, the app remembers that merchant for future uploads.
              </p>
              {rulesLoading ? (
                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading rules...
                </div>
              ) : merchantRules.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                  No rules yet. Tag a transaction on the Transactions page to teach the app.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {merchantRules.map((rule) => (
                    <li
                      key={rule.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {formatMerchantName(rule.merchant_key)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">→ {rule.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMerchantRule(rule.id)}
                        disabled={deletingRuleId === rule.id}
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                        aria-label={`Remove rule for ${formatMerchantName(rule.merchant_key)}`}
                      >
                        {deletingRuleId === rule.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-gradient overflow-hidden p-5">
              <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <div className="icon-chip flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white">
                    <Bot className="relative z-10 h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">AI uses this for</h3>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  <li>· Realistic monthly savings plans</li>
                  <li>· Rent & EMI-aware budgets</li>
                  <li>· &quot;Can I afford X?&quot; questions</li>
                  <li>· Sharper chat recommendations</li>
                </ul>
                <Link
                  href="/chat"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Try AI Assistant →
                </Link>
              </div>
            </div>

            {numbers.income > 0 && numbers.savingsGoal > 0 && (
              <div
                className={`rounded-2xl border p-4 ${
                  savingsGap >= 0
                    ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                    : "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
                }`}
              >
                <div className="flex items-start gap-3">
                  <PiggyBank
                    className={`mt-0.5 h-5 w-5 shrink-0 ${savingsGap >= 0 ? "text-emerald-600" : "text-amber-600"}`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {savingsGap >= 0 ? "Savings goal looks achievable" : "Goal may need adjustment"}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                      {savingsGap >= 0
                        ? `You have ${formatCurrency(savingsGap)} left after your goal and fixed costs.`
                        : `Your goal exceeds available room by ${formatCurrency(Math.abs(savingsGap))}. Consider trimming expenses or adjusting the target.`}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </aside>

          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="surface p-6 md:p-8">
              <div className="flex items-center gap-3">
                <div className="icon-chip flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 text-white dark:from-slate-600 dark:to-slate-800">
                  <User className="relative z-10 h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Basic info</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Used to personalize greetings and advice</p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <label className="block sm:max-w-md">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Full name</span>
                  <input
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="Your name"
                    className={inputClass}
                  />
                </label>
                <DateOfBirthField
                  value={form.dateOfBirth}
                  onChange={(value) => {
                    updateField("dateOfBirth", value);
                    if (dobError) setDobError(validateDateOfBirth(value));
                  }}
                  error={dobError}
                />
              </div>
            </section>

            <section className="surface p-6 md:p-8">
              <div className="flex items-center gap-3">
                <div className="icon-chip flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white">
                  <IndianRupee className="relative z-10 h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Financial details</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Not in your bank statements — add manually for better AI context
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {financialFields.map((field) => {
                  const Icon = field.icon;
                  const value = form[field.key];
                  return (
                    <label
                      key={field.key}
                      className="group rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/5"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`icon-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${field.gradient}`}
                        >
                          <Icon className="relative z-10 h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{field.label}</span>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{field.hint}</p>
                          <div className="relative mt-2">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={value}
                              onChange={(e) => updateField(field.key, e.target.value)}
                              placeholder="0"
                              className={`${inputClass} tabular mt-0 pl-8`}
                            />
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="sticky bottom-[7.5rem] z-10 flex justify-end pt-2 pb-1 md:bottom-14">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 ring-1 ring-black/5 transition hover:opacity-95 disabled:opacity-60 dark:ring-white/10"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save profile
              </button>
            </div>
          </form>
        </div>
      </div>

      <footer className="fixed inset-x-0 bottom-[4.25rem] z-20 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/80 md:bottom-0 dark:border-slate-800 dark:bg-slate-950/95 dark:supports-[backdrop-filter]:bg-slate-950/80">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Changes apply to AI insights and chat immediately after saving.
          </p>
        </div>
      </footer>
    </PageShell>
  );
}
