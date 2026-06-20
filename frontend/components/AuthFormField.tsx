"use client";

import { useState } from "react";
import { Eye, EyeOff, LucideIcon } from "lucide-react";

type AuthFormFieldProps = {
  id: string;
  label: string;
  type: "email" | "password" | "text";
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder: string;
  minLength?: number;
  hint?: string;
  error?: string | null;
  showPasswordToggle?: boolean;
  required?: boolean;
};

export function AuthFormField({
  id,
  label,
  type,
  icon: Icon,
  value,
  onChange,
  onBlur,
  placeholder,
  minLength,
  hint,
  error,
  showPasswordToggle = false,
  required = true,
}: AuthFormFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          id={id}
          type={inputType}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={isPassword ? "current-password" : type === "email" ? "email" : "off"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`auth-input w-full rounded-2xl border bg-white py-3 pl-11 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 ${
            showPasswordToggle || isPassword ? "pr-11" : "pr-4"
          } ${
            error
              ? "border-red-400 focus:border-red-400 focus:ring-red-500/10 dark:border-red-500 dark:focus:ring-red-500/20"
              : "border-slate-200/80 focus:border-indigo-400 focus:ring-indigo-500/10 dark:border-slate-700 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20"
          }`}
        />
        {isPassword && showPasswordToggle && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
