"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Check, Loader2, Lock, Mail, Rocket, User } from "lucide-react";

import { AuthFormField } from "@/components/AuthFormField";
import { AuthLayout } from "@/components/AuthLayout";
import { useAuth } from "@/hooks/useAuth";
import { validateEmail, validatePassword } from "@/lib/validation";

function passwordStrength(password: string) {
  if (password.length === 0) return { label: "", width: "0%", color: "bg-slate-200" };
  if (password.length < 8) return { label: "Too short", width: "33%", color: "bg-red-400" };
  if (password.length < 12) return { label: "Good", width: "66%", color: "bg-amber-400" };
  return { label: "Strong", width: "100%", color: "bg-emerald-400" };
}

export default function SignupPage() {
  const { signup } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(password);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password, 8);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await signup(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      mode="signup"
      title="Create your account"
      subtitle="Join FinAI Tracker and start managing expenses with AI insights."
      footer={
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400"
          >
            Sign in instead
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AuthFormField
          id="signup-name"
          label="Full name (optional)"
          type="text"
          icon={User}
          value={fullName}
          onChange={setFullName}
          placeholder="Your name"
          required={false}
        />

        <AuthFormField
          id="signup-email"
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

        <div>
          <AuthFormField
            id="signup-password"
            label="Password"
            type="password"
            icon={Lock}
            value={password}
            onChange={(value) => {
              setPassword(value);
              if (passwordError) setPasswordError(validatePassword(value, 8));
            }}
            onBlur={() => setPasswordError(validatePassword(password, 8))}
            placeholder="Create a strong password"
            error={passwordError}
            showPasswordToggle
          />
          {password.length > 0 && !passwordError && (
            <div className="mt-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className={`h-full rounded-full transition-all ${strength.color}`} style={{ width: strength.width }} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{strength.label}</p>
            </div>
          )}
        </div>

        <ul className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/50">
          {["Free AI expense insights", "Bank statement auto-import", "Secure authentication"].map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {item}
            </li>
          ))}
        </ul>

        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Privacy Policy
          </Link>
          .
        </p>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:shadow-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create account
              <Rocket className="h-4 w-4 transition group-hover:-translate-y-0.5" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
