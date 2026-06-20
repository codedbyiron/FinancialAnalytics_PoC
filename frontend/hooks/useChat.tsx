"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/hooks/useAuth";
import {
  ChatMessage,
  clearChatHistory,
  getDefaultMessages,
  readChatHistory,
  writeChatHistory,
} from "@/lib/chatStorage";
import { api, isSessionExpired } from "@/services/api";

type ChatContextValue = {
  messages: ChatMessage[];
  loading: boolean;
  sendMessage: (content: string) => Promise<void>;
  resetChat: () => void;
};

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(getDefaultMessages);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setMessages(getDefaultMessages());
      setLoading(false);
      return;
    }

    const stored = readChatHistory(user.id);
    setMessages(stored ?? getDefaultMessages());
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    writeChatHistory(user.id, messages);
  }, [messages, user]);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || loading || !token) return;

      const history = messages.map(({ role, content: messageContent }) => ({
        role,
        content: messageContent,
      }));

      setMessages((current) => [...current, { role: "user", content: trimmed }]);
      setLoading(true);

      try {
        const response = await api.chat(token, trimmed, history);
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: response.reply,
            transactions: response.referenced_transactions,
          },
        ]);
      } catch (err) {
        if (isSessionExpired(err)) return;
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: err instanceof Error ? err.message : "Unable to get a response right now.",
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, token],
  );

  const resetChat = useCallback(() => {
    if (user) clearChatHistory(user.id);
    setMessages(getDefaultMessages());
    setLoading(false);
  }, [user]);

  const value = useMemo(
    () => ({ messages, loading, sendMessage, resetChat }),
    [messages, loading, sendMessage, resetChat],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within ChatProvider");
  }
  return context;
}
