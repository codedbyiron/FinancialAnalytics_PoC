"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, RotateCcw, Send, Sparkles, User, Wallet } from "lucide-react";

import { ReferencedTransactions } from "@/components/ReferencedTransactions";
import { useChat } from "@/hooks/useChat";

const suggestions = [
  "Where am I overspending?",
  "How can I save ₹5,000 more per month?",
  "What's my biggest unnecessary expense?",
  "Break down my food spending",
];

const contextTips = [
  "Upload 2-3 months of statements for better trend analysis",
  "Mention your monthly income if salary isn't in statements",
  "Share savings goals (e.g. save ₹10k/month)",
  "List fixed costs: rent, EMIs, insurance",
];

type ChatInterfaceProps = {
  pendingPrompt?: string | null;
  onPromptHandled?: () => void;
};

export function ChatInterface({ pendingPrompt = null, onPromptHandled }: ChatInterfaceProps) {
  const { messages, loading, sendMessage, resetChat } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottom = useRef(true);
  const [input, setInput] = useState("");

  useEffect(() => {
    if (scrollRef.current && shouldStickToBottom.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    shouldStickToBottom.current = distanceFromBottom < 80;
  };

  const handleSend = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    setInput("");
    shouldStickToBottom.current = true;
    await sendMessage(content);
  };

  useEffect(() => {
    if (!pendingPrompt || loading) return;

    shouldStickToBottom.current = true;
    void sendMessage(pendingPrompt).finally(() => onPromptHandled?.());
  }, [pendingPrompt, loading, sendMessage, onPromptHandled]);

  return (
    <div className="glass-card flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-200/70 shadow-xl dark:border-slate-700">
      <div className="shrink-0 border-b border-slate-200/70 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-6 py-5 text-white dark:border-slate-700">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold">FinAI Assistant</p>
              <p className="flex items-center gap-1.5 text-xs text-indigo-100">
                <Sparkles className="h-3.5 w-3.5" />
                Answers grounded in your uploaded statements
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetChat}
              disabled={loading || messages.length <= 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-indigo-50 transition hover:bg-white/20 disabled:opacity-50"
              title="Clear chat history"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            <div className="hidden rounded-2xl bg-white/10 px-3 py-2 text-xs font-medium text-indigo-50 sm:block">
              <Wallet className="mb-1 h-4 w-4" />
              Bank + merchant aware
            </div>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="chat-scroll min-h-0 flex-1 space-y-5 overflow-y-auto bg-gradient-to-b from-slate-50/80 to-white px-4 py-6 dark:from-slate-900 dark:to-slate-950 sm:px-6"
      >
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}-${message.content.slice(0, 24)}`}
            className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
                message.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-indigo-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700"
              }`}
            >
              {message.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div className={`max-w-[88%] sm:max-w-[78%] ${message.role === "user" ? "text-right" : "text-left"}`}>
              <div
                className={`rounded-3xl px-4 py-3 text-sm leading-7 shadow-sm ${
                  message.role === "user"
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white"
                    : "border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                }`}
              >
                {message.content.split("\n").map((line, lineIndex) => (
                  <p key={lineIndex} className={lineIndex > 0 ? "mt-2" : undefined}>
                    {line}
                  </p>
                ))}
              </div>
              {message.role === "assistant" && message.transactions && message.transactions.length > 0 && (
                <ReferencedTransactions transactions={message.transactions} />
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-indigo-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                Analyzing your transactions...
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-200/70 bg-white/90 p-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 sm:p-5">
        <div className="mb-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 dark:border-indigo-500/20 dark:bg-indigo-500/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
            For better advice, share
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {contextTips.map((tip) => (
              <span
                key={tip}
                className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-slate-600 ring-1 ring-indigo-100 dark:bg-slate-900/60 dark:text-slate-300 dark:ring-indigo-500/20"
              >
                {tip}
              </span>
            ))}
          </div>
        </div>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => handleSend(suggestion)}
              disabled={loading}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <textarea
            value={input}
            rows={1}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask for savings advice, spending breakdowns, or budget help..."
            className="max-h-32 min-h-[48px] flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-95 disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
