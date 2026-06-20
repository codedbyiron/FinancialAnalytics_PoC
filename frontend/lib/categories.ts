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
