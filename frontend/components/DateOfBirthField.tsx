"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar } from "lucide-react";

import {
  MONTHS,
  composeIsoDate,
  daysInMonth,
  getMinBirthYear,
  parseIsoDate,
} from "@/lib/dateOfBirth";

type DateOfBirthFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
};

const selectClass =
  "w-full appearance-none rounded-xl border border-slate-200/80 bg-white px-3 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20";

export function DateOfBirthField({ value, onChange, error }: DateOfBirthFieldProps) {
  const parsed = parseIsoDate(value);
  const [day, setDay] = useState(parsed?.day ?? "");
  const [month, setMonth] = useState(parsed?.month ?? "");
  const [year, setYear] = useState(parsed?.year ?? "");

  const currentYear = new Date().getFullYear();
  const minYear = getMinBirthYear();

  useEffect(() => {
    const next = parseIsoDate(value);
    setDay(next?.day ?? "");
    setMonth(next?.month ?? "");
    setYear(next?.year ?? "");
  }, [value]);

  const yearOptions = useMemo(
    () => Array.from({ length: currentYear - minYear + 1 }, (_, index) => String(currentYear - index)),
    [currentYear, minYear],
  );

  const dayOptions = useMemo(() => {
    if (!month || !year) return Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, "0"));

    const total = daysInMonth(Number(year), Number(month));
    return Array.from({ length: total }, (_, index) => String(index + 1).padStart(2, "0"));
  }, [month, year]);

  const updateDate = (nextDay: string, nextMonth: string, nextYear: string) => {
    setDay(nextDay);
    setMonth(nextMonth);
    setYear(nextYear);

    if (!nextDay || !nextMonth || !nextYear) {
      onChange("");
      return;
    }

    let safeDay = nextDay;
    const maxDay = daysInMonth(Number(nextYear), Number(nextMonth));
    if (Number(safeDay) > maxDay) {
      safeDay = String(maxDay).padStart(2, "0");
      setDay(safeDay);
    }

    onChange(composeIsoDate(nextYear, nextMonth, safeDay));
  };

  const hasValue = Boolean(day && month && year);
  const displayValue = hasValue
    ? new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div>
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-slate-400" />
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Date of birth</span>
      </div>

      <div
        className={`mt-2 rounded-2xl border bg-slate-50/60 p-3 dark:bg-slate-800/40 ${
          error
            ? "border-red-300 dark:border-red-500/40"
            : "border-slate-200/80 dark:border-slate-700"
        }`}
      >
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Day
            </span>
            <select
              value={day}
              onChange={(e) => updateDate(e.target.value, month, year)}
              className={`${selectClass} mt-1`}
            >
              <option value="">Day</option>
              {dayOptions.map((option) => (
                <option key={option} value={option}>
                  {Number(option)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Month
            </span>
            <select
              value={month}
              onChange={(e) => updateDate(day, e.target.value, year)}
              className={`${selectClass} mt-1`}
            >
              <option value="">Month</option>
              {MONTHS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Year
            </span>
            <select
              value={year}
              onChange={(e) => updateDate(day, month, e.target.value)}
              className={`${selectClass} mt-1`}
            >
              <option value="">Year</option>
              {yearOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>

        {displayValue && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
            <Calendar className="h-4 w-4 text-indigo-500" />
            {displayValue}
          </p>
        )}
      </div>

      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Future dates are not allowed.</p>
      {error && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
