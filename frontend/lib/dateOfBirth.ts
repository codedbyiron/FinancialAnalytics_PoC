export function getTodayIso(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMinBirthYear(): number {
  return new Date().getFullYear() - 120;
}

export function parseIsoDate(iso: string): { year: string; month: string; day: string } | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = match[1];
  const month = match[2];
  const day = match[3];
  const monthNum = Number(month);
  const dayNum = Number(day);

  if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) return null;

  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function composeIsoDate(year: string, month: string, day: string): string {
  if (!year || !month || !day) return "";
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function validateDateOfBirth(iso: string): string | null {
  if (!iso.trim()) return null;

  const parsed = parseIsoDate(iso);
  if (!parsed) return "Enter a valid date of birth";

  const { year, month, day } = parsed;
  const yearNum = Number(year);
  const monthNum = Number(month);
  const dayNum = Number(day);

  if (yearNum < getMinBirthYear() || yearNum > new Date().getFullYear()) {
    return "Enter a valid year of birth";
  }

  if (dayNum > daysInMonth(yearNum, monthNum)) {
    return "Enter a valid day for the selected month";
  }

  const candidate = new Date(yearNum, monthNum - 1, dayNum);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (candidate > today) {
    return "Date of birth cannot be in the future";
  }

  return null;
}

export const MONTHS = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];
