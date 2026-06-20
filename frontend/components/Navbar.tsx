"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  FileText,
  List,
  LogOut,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";

import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";

const links = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: BarChart3 },
  { href: "/transactions", label: "Transactions", shortLabel: "Txns", icon: List },
  { href: "/statements", label: "Statements", shortLabel: "Files", icon: FileText },
  { href: "/chat", label: "AI Assistant", shortLabel: "AI", icon: Bot },
  { href: "/profile", label: "Profile", shortLabel: "Profile", icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-white/40 bg-white/70 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-900/70">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-4 md:px-6">
        {/* Logo — never shrinks */}
        <Link href="/dashboard" className="group flex shrink-0 items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 transition group-hover:scale-105">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">FinAI Tracker</p>
            <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3 w-3 text-amber-500" />
              Smart expense insights
            </p>
          </div>
        </Link>

        {/* Center nav — takes remaining space, won't push into actions */}
        <nav className="hidden min-w-0 flex-1 items-center justify-center md:flex">
          <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl p-0.5 lg:gap-1">
            {links.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={link.label}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium transition lg:gap-2 lg:px-3.5 lg:py-2.5 xl:px-4 ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-500/20"
                      : "text-slate-600 hover:bg-white/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="hidden xl:inline">{link.label}</span>
                  <span className="hidden lg:inline xl:hidden">{link.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Actions — never shrinks */}
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle compact />
          <div className="hidden max-w-[140px] truncate rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 xl:block xl:max-w-[200px]">
            {user.email}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 sm:px-3"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex gap-1.5 overflow-x-auto border-t border-slate-200/60 px-3 py-2 dark:border-slate-800 md:hidden">
        {links.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                active
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {link.shortLabel}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
