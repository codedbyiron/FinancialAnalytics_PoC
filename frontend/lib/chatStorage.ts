import { Transaction } from "@/services/api";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  transactions?: Transaction[];
};

const STORAGE_PREFIX = "expense_tracker_chat_";

export const WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm your AI finance coach. I analyze your uploaded statements to find savings opportunities, spot overspending, and give actionable advice in ₹.\n\nFor the best results, tell me your monthly income, savings goal, and fixed expenses (rent, EMIs) — especially if they're not in your statements.",
};

export function getDefaultMessages(): ChatMessage[] {
  return [WELCOME_MESSAGE];
}

export function readChatHistory(userId: number): ChatMessage[] | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    return parsed.filter(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0,
    );
  } catch {
    return null;
  }
}

export function writeChatHistory(userId: number, messages: ChatMessage[]) {
  if (typeof window === "undefined") return;

  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(messages));
  } catch {
    // Ignore quota errors — in-memory context still keeps the session alive.
  }
}

export function clearChatHistory(userId?: number) {
  if (typeof window === "undefined") return;

  if (userId) {
    sessionStorage.removeItem(`${STORAGE_PREFIX}${userId}`);
    return;
  }

  Object.keys(sessionStorage)
    .filter((key) => key.startsWith(STORAGE_PREFIX))
    .forEach((key) => sessionStorage.removeItem(key));
}
