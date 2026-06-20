"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, Loader2, Mail } from "lucide-react";

import { AuthFormField } from "@/components/AuthFormField";
import { AuthLayout } from "@/components/AuthLayout";
import { toastError, toastSuccess } from "@/lib/toast";
import { validateEmail } from "@/lib/validation";
import { api } from "@/services/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextEmailError = validateEmail(email);
    setEmailError(nextEmailError);
    if (nextEmailError) return;

    setLoading(true);
    setError(null);
    try {
      const response = await api.forgotPassword(email.trim());
      setSent(true);
      toastSuccess(response.message);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed";
      setError(message);
      toastError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      mode="login"
      title="Forgot password?"
      subtitle="Enter your email and we'll send a reset link if an account exists."
      footer={
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <p>If an account exists for <strong>{email}</strong>, a reset link has been sent.</p>
          <p className="mt-2 text-xs opacity-80">
            No email configured locally? Check backend logs for the reset link: <code>docker compose logs backend</code>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthFormField
            id="forgot-email"
            label="Email address"
            type="email"
            icon={Mail}
            value={email}
            onChange={(value) => {
              setEmail(value);
              if (emailError) setEmailError(validateEmail(value));
            }}
            onBlur={() => setEmailError(validateEmail(email))}
            placeholder="you@email.com"
            error={emailError}
          />

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send reset link"
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
