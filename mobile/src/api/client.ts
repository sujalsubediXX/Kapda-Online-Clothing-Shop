import { API_URL } from "../config";
import { useAuth } from "../store/auth";

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const { refreshToken, setTokens, clear } = useAuth.getState();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) { await clear(); return false; }
    const d = (await res.json()) as { accessToken: string; refreshToken: string };
    await setTokens(d.accessToken, d.refreshToken);
    return true;
  } catch {
    return false; // network problem: keep the session, let the caller retry later
  }
}

interface Opts { method?: string; body?: unknown; auth?: boolean }

export async function api<T>(path: string, opts: Opts = {}, retried = false): Promise<T> {
  const { accessToken } = useAuth.getState();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: opts.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(opts.auth !== false && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.", "NETWORK");
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && !retried && opts.auth !== false && useAuth.getState().refreshToken) {
    refreshing ??= refreshTokens().finally(() => { refreshing = null; });
    if (await refreshing) return api<T>(path, opts, true);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = (data as { error?: { message?: string; code?: string } }).error;
    throw new ApiError(res.status, e?.message ?? "Something went wrong. Please try again.", e?.code);
  }
  return data as T;
}
