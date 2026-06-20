"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { ArrowLeft, Loader2, Lock } from "lucide-react";

import { AuthFormField } from "@/components/AuthFormField";
import { AuthLayout } from "@/components/AuthLayout";
import { toastError, toastSuccess } from "@/lib/toast";
import { validatePassword } from "@/lib/validation";
import { api } from "@/services/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextPasswordError = validatePassword(password, 8);
    setPasswordError(nextPasswordError);

    if (nextPasswordError) return;
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!token) {
      setError("Invalid reset link. Request a new one.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.resetPassword(token, password);
      setDone(true);
      toastSuccess(response.message);
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Reset failed";
      setError(message);
      toastError(message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
        This reset link is invalid.{" "}
        <Link href="/forgot-password" className="font-semibold underline">
          Request a new one
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
        Password updated. Redirecting to sign in...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <AuthFormField
        id="reset-password"
        label="New password"
        type="password"
        icon={Lock}
        value={password}
        onChange={(value) => {
          setPassword(value);
          if (passwordError) setPasswordError(validatePassword(value, 8));
        }}
        onBlur={() => setPasswordError(validatePassword(password, 8))}
        placeholder="At least 8 characters"
        error={passwordError}
        showPasswordToggle
      />
      <AuthFormField
        id="reset-confirm"
        label="Confirm password"
        type="password"
        icon={Lock}
        value={confirmPassword}
        onChange={setConfirmPassword}
        placeholder="Repeat new password"
        showPasswordToggle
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
            Updating...
          </>
        ) : (
          "Update password"
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      mode="login"
      title="Set a new password"
      subtitle="Choose a strong password for your account."
      footer={
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </p>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Loading...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
