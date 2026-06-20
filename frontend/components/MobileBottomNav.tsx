"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bot, List, Upload, User } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";

const sideLinks = [
  { href: "/dashboard", label: "Home", icon: BarChart3 },
  { href: "/transactions", label: "Txns", icon: List },
  { href: "/chat", label: "AI", icon: Bot },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (!user) return null;

  return (
    <nav
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
      aria-label="Main navigation"
    >
      <div className="mx-auto grid h-[4.25rem] max-w-lg grid-cols-5 items-end px-2 pb-2">
        {sideLinks.slice(0, 2).map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition ${
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-indigo-600 dark:text-indigo-400" : ""}`} />
              {link.label}
            </Link>
          );
        })}

        <Link
          href="/statements"
          className="relative -top-3 flex flex-col items-center justify-center"
          aria-label="Upload statement"
        >
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 transition ${
              pathname === "/statements" ? "ring-4 ring-indigo-200 dark:ring-indigo-500/30" : ""
            }`}
          >
            <Upload className="h-6 w-6" />
          </div>
          <span
            className={`mt-1 text-[11px] font-semibold ${
              pathname === "/statements" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Upload
          </span>
        </Link>

        {sideLinks.slice(2).map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition ${
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-indigo-600 dark:text-indigo-400" : ""}`} />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
