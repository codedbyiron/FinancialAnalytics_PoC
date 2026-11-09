"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { clearChatHistory } from "@/lib/chatStorage";
import { toastInfo } from "@/lib/toast";
import { api, isSessionExpired, resetUnauthorizedState, setUnauthorizedHandler, User } from "@/services/api";

const TOKEN_KEY = "expense_tracker_token";

type AuthContextValue = {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(user);
  userRef.current = user;

  const clearSession = useCallback(
    (options?: { showExpiredToast?: boolean }) => {
      const userId = userRef.current?.id;
      localStorage.removeItem(TOKEN_KEY);
      if (userId) clearChatHistory(userId);
      setToken(null);
      setUser(null);
      if (options?.showExpiredToast) {
        toastInfo("Your session expired. Please sign in again.");
      }
      router.replace("/login");
    },
    [router],
  );

  const clearSessionRef = useRef(clearSession);
  clearSessionRef.current = clearSession;

  useEffect(() => {
    setUnauthorizedHandler(() => clearSession({ showExpiredToast: true }));
    return () => setUnauthorizedHandler(() => {});
  }, [clearSession]);

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setToken(stored);
    api
      .me(stored)
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch((err) => {
        if (cancelled || isSessionExpired(err)) return;
        clearSessionRef.current();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // The saved session is loaded once. Depending on clearSession would refetch
    // after every profile update and flood GET /api/auth/me.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const establishSession = useCallback(
    async (accessToken: string, destination?: string) => {
      resetUnauthorizedState();
      localStorage.setItem(TOKEN_KEY, accessToken);
      setToken(accessToken);
      const profile = await api.me(accessToken);
      setUser(profile);
      document.documentElement.style.removeProperty("overflow");
      document.body.style.removeProperty("overflow");

      if (destination) {
        router.push(destination);
        return;
      }

      const onboarding = await api.getOnboardingStatus(accessToken);
      router.push(onboarding.is_complete ? "/dashboard" : "/onboarding");
    },
    [router],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await api.login(email, password);
      await establishSession(response.access_token);
    },
    [establishSession],
  );

  const signup = useCallback(
    async (email: string, password: string, fullName?: string) => {
      await api.signup(email, password, fullName);
      const response = await api.login(email, password);
      await establishSession(response.access_token, "/onboarding");
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    const userId = user?.id;
    if (token) {
      try {
        await api.logout(token);
      } catch {
        // Ignore logout API errors and clear local session.
      }
    }
    resetUnauthorizedState();
    localStorage.removeItem(TOKEN_KEY);
    if (userId) clearChatHistory(userId);
    setToken(null);
    setUser(null);
    router.push("/login");
  }, [router, token, user]);

  const value = useMemo(
    () => ({ token, user, loading, login, signup, logout }),
    [token, user, loading, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export function useRequireAuth() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.loading && !auth.token) {
      router.replace("/login");
    }
  }, [auth.loading, auth.token, router]);

  return auth;
}
