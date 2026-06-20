import { OnboardingStatus } from "@/services/api";

const DISMISSED_KEY = "expense_tracker_onboarding_dismissed";

export function isOnboardingDismissed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(DISMISSED_KEY) === "true";
}

export function dismissOnboarding() {
  localStorage.setItem(DISMISSED_KEY, "true");
}

export function clearOnboardingDismissed() {
  localStorage.removeItem(DISMISSED_KEY);
}

export const ONBOARDING_STEPS = [
  {
    id: "profile",
    title: "Complete your profile",
    description: "Add your name and monthly income so AI advice is personalized.",
    href: "/profile",
    cta: "Set up profile",
  },
  {
    id: "statement",
    title: "Upload a bank statement",
    description: "Import PDF, CSV, or Excel to unlock charts and insights.",
    href: "/statements",
    cta: "Upload statement",
  },
  {
    id: "transactions",
    title: "Review your transactions",
    description: "Tag categories for sharper spending breakdowns.",
    href: "/transactions",
    cta: "Tag transactions",
  },
] as const;

export function getStepCompletion(status: OnboardingStatus) {
  return {
    profile: status.profile_complete,
    statement: status.has_statement,
    transactions: status.has_transactions,
  };
}
