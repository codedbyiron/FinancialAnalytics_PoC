export const TRANSACTION_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Rent",
  "Utilities",
  "Healthcare",
  "Investment",
  "Entertainment",
  "Salary",
  "Transfer",
  "Miscellaneous",
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Travel: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Shopping: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Rent: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Utilities: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  Healthcare: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  Investment: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  Entertainment: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  Salary: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Transfer: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
  Miscellaneous: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
};

export const CUSTOM_CATEGORY_SUGGESTIONS = [
  "Credit card bill",
  "Internet",
  "Phone bill",
  "Insurance",
] as const;

export const CUSTOM_BASE_CATEGORY_OPTIONS = ["Utilities", "Miscellaneous"] as const;

export type CustomCategoryInfo = {
  name: string;
  base_category: string | null;
};

export function getCategoryColor(category: string, customCategories: CustomCategoryInfo[] = []): string {
  if (CATEGORY_COLORS[category]) {
    return CATEGORY_COLORS[category];
  }

  const custom = customCategories.find((entry) => entry.name === category);
  if (custom?.base_category && CATEGORY_COLORS[custom.base_category]) {
    return CATEGORY_COLORS[custom.base_category];
  }

  return CATEGORY_COLORS.Miscellaneous;
}

export function getCustomCategoryNames(categories: CategoriesResponseLike): string[] {
  const defaults = new Set(categories.default);
  return categories.all.filter((name) => !defaults.has(name));
}

export type CategoriesResponseLike = {
  default: string[];
  custom: CustomCategoryInfo[];
  all: string[];
};
