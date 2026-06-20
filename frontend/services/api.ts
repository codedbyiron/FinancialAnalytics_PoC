export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type User = {
  id: number;
  email: string;
  full_name?: string | null;
  date_of_birth?: string | null;
  monthly_income?: string | null;
  monthly_savings_goal?: string | null;
  monthly_rent?: string | null;
  monthly_emi?: string | null;
  created_at: string;
};

export type ProfileUpdate = {
  full_name?: string | null;
  date_of_birth?: string | null;
  monthly_income?: number | null;
  monthly_savings_goal?: number | null;
  monthly_rent?: number | null;
  monthly_emi?: number | null;
};

export type Statement = {
  id: number;
  file_name: string;
  file_type: string;
  uploaded_at: string;
  status: string;
  transaction_count: number;
  learned_category_count?: number;
  bank_name?: string | null;
  download_url?: string | null;
};

export type Transaction = {
  id: number;
  statement_id: number | null;
  transaction_date: string;
  description: string;
  amount: string;
  transaction_type: string;
  balance: string | null;
  category: string;
  created_at: string;
  bank_name?: string | null;
  counterparty_bank?: string | null;
};

export type CustomCategory = {
  name: string;
  base_category: string | null;
};

export type CategoriesResponse = {
  default: string[];
  custom: CustomCategory[];
  all: string[];
};

export type MerchantRule = {
  id: number;
  merchant_key: string;
  category: string;
  created_at: string;
  updated_at: string;
};

export type TransactionCategoryUpdateResult = {
  transaction: Transaction;
  merchant_rule: MerchantRule | null;
  retroactive_updates: number;
};

export type OnboardingStatus = {
  profile_complete: boolean;
  has_statement: boolean;
  has_transactions: boolean;
  steps_completed: number;
  total_steps: number;
  is_complete: boolean;
};

export type DashboardData = {
  overview: {
    total_income: string;
    total_expenses: string;
    savings: string;
    current_month_spend: string;
  };
  monthly_spend_trend: { month: string; amount: string }[];
  category_wise_spend: { category: string; amount: string }[];
  income_vs_expense: { month: string; income: string; expense: string }[];
};

export type InsightsData = {
  spending_summary: string;
  top_expense_categories: string[];
  savings_suggestions: string[];
  unusual_spending: string[];
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export class SessionExpiredError extends ApiError {
  constructor() {
    super("Session expired", 401);
  }
}

let onUnauthorized: (() => void) | null = null;
let unauthorizedNotified = false;

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export function resetUnauthorizedState() {
  unauthorizedNotified = false;
}

export function isSessionExpired(err: unknown): boolean {
  return err instanceof SessionExpiredError;
}

function notifyUnauthorized() {
  if (unauthorizedNotified) return;
  unauthorizedNotified = true;
  onUnauthorized?.();
}

const AUTH_EXEMPT_PATHS = new Set(["/api/auth/logout"]);

function handleAuthFailure(status: number, token?: string | null, path?: string) {
  if (status === 401 && token && (!path || !AUTH_EXEMPT_PATHS.has(path))) {
    notifyUnauthorized();
    throw new SessionExpiredError();
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Request failed" }));
    const detail = typeof errorBody.detail === "string" ? errorBody.detail : "Request failed";
    handleAuthFailure(response.status, token, path);
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  signup: (email: string, password: string, fullName?: string) =>
    request<User>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName || null }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string; token_type: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, password: string) =>
    request<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),

  logout: (token: string) =>
    request<{ message: string }>("/api/auth/logout", { method: "POST" }, token),

  me: (token: string) => request<User>("/api/auth/me", {}, token),

  getProfile: (token: string) => request<User>("/api/profile", {}, token),

  updateProfile: (token: string, profile: ProfileUpdate) =>
    request<User>("/api/profile", { method: "PATCH", body: JSON.stringify(profile) }, token),

  getOnboardingStatus: (token: string) => request<OnboardingStatus>("/api/onboarding/status", {}, token),

  getDashboard: (token: string) => request<DashboardData>("/api/dashboard", {}, token),

  getStatements: (token: string) => request<Statement[]>("/api/statements", {}, token),

  resetStatements: (token: string) =>
    request<{ transactions_deleted: number; statements_deleted: number }>(
      "/api/statements/all",
      { method: "DELETE" },
      token,
    ),

  downloadStatement: async (token: string, statementId: number, fileName: string) => {
    const response = await fetch(`${API_BASE_URL}/api/statements/${statementId}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ detail: "Download failed" }));
      const detail = typeof errorBody.detail === "string" ? errorBody.detail : "Download failed";
      handleAuthFailure(response.status, token, `/api/statements/${statementId}/download`);
      throw new ApiError(detail, response.status);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },

  deleteStatement: (token: string, statementId: number) =>
    request<{ statement_id: number; transactions_deleted: number }>(
      `/api/statements/${statementId}`,
      { method: "DELETE" },
      token,
    ),

  uploadStatement: (token: string, file: File, pdfPassword?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (pdfPassword) {
      formData.append("pdf_password", pdfPassword);
    }
    return request<Statement>("/api/statements/upload", { method: "POST", body: formData }, token);
  },

  getTransactions: (token: string, params?: { keyword?: string; category?: string }) => {
    const search = new URLSearchParams();
    if (params?.keyword) search.set("keyword", params.keyword);
    if (params?.category) search.set("category", params.category);
    const query = search.toString();
    return request<Transaction[]>(`/api/transactions${query ? `?${query}` : ""}`, {}, token);
  },

  getCategories: (token: string) => request<CategoriesResponse>("/api/transactions/categories", {}, token),

  createCustomCategory: (token: string, name: string, baseCategory?: string) =>
    request<CustomCategory>(
      "/api/transactions/categories",
      {
        method: "POST",
        body: JSON.stringify({ name, base_category: baseCategory ?? null }),
      },
      token,
    ),

  updateTransactionCategory: (token: string, transactionId: number, category: string) =>
    request<TransactionCategoryUpdateResult>(
      `/api/transactions/${transactionId}`,
      { method: "PATCH", body: JSON.stringify({ category }) },
      token,
    ),

  getMerchantRules: (token: string) => request<MerchantRule[]>("/api/merchant-rules", {}, token),

  deleteMerchantRule: (token: string, ruleId: number) =>
    request<void>(`/api/merchant-rules/${ruleId}`, { method: "DELETE" }, token),

  exportTransactions: async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ detail: "Export failed" }));
      const detail = typeof errorBody.detail === "string" ? errorBody.detail : "Export failed";
      handleAuthFailure(response.status, token, "/api/transactions/export");
      throw new ApiError(detail, response.status);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },

  getInsights: (token: string) =>
    request<InsightsData>("/api/ai/insights", { method: "POST", body: JSON.stringify({}) }, token),

  chat: (token: string, message: string, history: ChatMessage[]) =>
    request<{ reply: string; referenced_transactions: Transaction[] }>(
      "/api/ai/chat",
      { method: "POST", body: JSON.stringify({ message, history }) },
      token,
    ),
};

export { ApiError };
