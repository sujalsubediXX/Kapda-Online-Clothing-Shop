import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import type { User } from "../api/types";

const KEY = "kapada.session";

interface Session { accessToken: string; refreshToken: string; user: User }

interface AuthState {
  status: "loading" | "in" | "out";
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  init: () => Promise<void>;
  setSession: (s: Session) => Promise<void>;
  setTokens: (access: string, refresh: string) => Promise<void>;
  setUser: (u: User) => Promise<void>;
  clear: () => Promise<void>;
}

const persist = (s: Session | null) =>
  s ? SecureStore.setItemAsync(KEY, JSON.stringify(s)).catch(() => {}) : SecureStore.deleteItemAsync(KEY).catch(() => {});

export const useAuth = create<AuthState>((set, get) => ({
  status: "loading",
  user: null,
  accessToken: null,
  refreshToken: null,
  init: async () => {
    try {
      const raw = await SecureStore.getItemAsync(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Session;
        return set({ status: "in", user: s.user, accessToken: s.accessToken, refreshToken: s.refreshToken });
      }
    } catch { /* fall through */ }
    set({ status: "out" });
  },
  setSession: async (s) => {
    set({ status: "in", user: s.user, accessToken: s.accessToken, refreshToken: s.refreshToken });
    await persist(s);
  },
  setTokens: async (accessToken, refreshToken) => {
    const { user } = get();
    set({ accessToken, refreshToken });
    if (user) await persist({ accessToken, refreshToken, user });
  },
  setUser: async (user) => {
    const { accessToken, refreshToken } = get();
    set({ user });
    if (accessToken && refreshToken) await persist({ accessToken, refreshToken, user });
  },
  clear: async () => {
    set({ status: "out", user: null, accessToken: null, refreshToken: null });
    await persist(null);
  },
}));
