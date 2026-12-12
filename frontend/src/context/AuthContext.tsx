"use client";

/**
 * Mocked authentication. "Logging in" means picking one of the seeded demo
 * accounts; the id is stored locally and sent to the API as X-User-Id.
 * Guests can travel; hosts can additionally manage listings.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { api, getStoredUserId, setStoredUserId } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthApi {
  user: User | null;
  demoUsers: User[];
  ready: boolean; // true once we know whether someone is logged in
  loginOpen: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  switchTo: (user: User) => void;
  logout: () => void;
  becomeHost: () => Promise<User>;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [ready, setReady] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.demoUsers().then((users) => !cancelled && setDemoUsers(users)).catch(() => {});

    async function restoreSession() {
      const stored = getStoredUserId();
      const me = await (stored
        ? api.me().catch(() => {
            setStoredUserId(null); // the stored account no longer exists
            return null;
          })
        : Promise.resolve(null));
      if (cancelled) return;
      setUser(me);
      setReady(true);
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const switchTo = useCallback((next: User) => {
    setStoredUserId(next.id);
    setUser(next);
    setLoginOpen(false);
  }, []);

  const logout = useCallback(() => {
    setStoredUserId(null);
    setUser(null);
  }, []);

  const becomeHost = useCallback(async () => {
    const updated = await api.becomeHost();
    setUser(updated);
    setDemoUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
    return updated;
  }, []);

  const value = useMemo<AuthApi>(
    () => ({
      user, demoUsers, ready, loginOpen, switchTo, logout, becomeHost,
      openLogin: () => setLoginOpen(true),
      closeLogin: () => setLoginOpen(false),
    }),
    [user, demoUsers, ready, loginOpen, switchTo, logout, becomeHost],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
