import { InsightsData } from "@/services/api";

const CACHE_TTL_MS = 10 * 60 * 1000;

type CachedInsights = {
  savedAt: number;
  data: InsightsData;
};

export function buildInsightsFingerprint(
  income: string,
  expenses: string,
  categoryCount: number,
): string {
  return `${income}:${expenses}:${categoryCount}`;
}

export function readInsightsCache(fingerprint: string): InsightsData | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(`insights:${fingerprint}`);
    if (!raw) return null;

    const cached = JSON.parse(raw) as CachedInsights;
    if (Date.now() - cached.savedAt > CACHE_TTL_MS) {
      sessionStorage.removeItem(`insights:${fingerprint}`);
      return null;
    }

    return cached.data;
  } catch {
    return null;
  }
}

export function writeInsightsCache(fingerprint: string, data: InsightsData): void {
  if (typeof window === "undefined") return;

  try {
    const cached: CachedInsights = { savedAt: Date.now(), data };
    sessionStorage.setItem(`insights:${fingerprint}`, JSON.stringify(cached));
  } catch {
    // Ignore quota errors
  }
}

export function clearInsightsCache(): void {
  if (typeof window === "undefined") return;

  Object.keys(sessionStorage)
    .filter((key) => key.startsWith("insights:"))
    .forEach((key) => sessionStorage.removeItem(key));
}
