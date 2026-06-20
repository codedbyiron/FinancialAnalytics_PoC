"use client";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/hooks/useTheme";

type ThemeToggleProps = {
  className?: string;
  compact?: boolean;
};

export function ThemeToggle({ className = "", compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 ${
        compact ? "h-9 w-9 p-0 lg:h-auto lg:w-auto lg:px-3 lg:py-2" : "px-3 py-2"
      } ${className}`}
    >
      {theme === "dark" ? (
        <>
          <Sun className="h-4 w-4 shrink-0 text-amber-400" />
          {!compact && <span className="hidden sm:inline">Light</span>}
          {compact && <span className="hidden lg:inline">Light</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 shrink-0 text-indigo-500" />
          {!compact && <span className="hidden sm:inline">Dark</span>}
          {compact && <span className="hidden lg:inline">Dark</span>}
        </>
      )}
    </button>
  );
}
