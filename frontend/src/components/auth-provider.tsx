"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, tokenStore } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthResponse = { access_token: string; user: User };

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { email: string; password: string; full_name: string; is_host: boolean }) => Promise<User>;
  logout: () => void;
  updateUser: (patch: Partial<Pick<User, "full_name" | "avatar_url" | "is_host">>) => Promise<User>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // The token lives in localStorage, so the session can only be restored in the browser.
    const token = tokenStore.get();
    const me = token ? api<User>("/api/auth/me") : Promise.resolve(null);
    me.then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const finish = useCallback((res: AuthResponse) => {
    tokenStore.set(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login: (email, password) =>
        api<AuthResponse>("/api/auth/login", { method: "POST", body: { email, password }, auth: false }).then(finish),
      register: (data) =>
        api<AuthResponse>("/api/auth/register", { method: "POST", body: data, auth: false }).then(finish),
      logout: () => {
        tokenStore.clear();
        setUser(null);
      },
      updateUser: async (patch) => {
        const u = await api<User>("/api/users/me", { method: "PATCH", body: patch });
        setUser(u);
        return u;
      },
    }),
    [user, loading, finish],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
