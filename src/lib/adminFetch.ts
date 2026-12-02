import { auth } from './firebase';

const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Held strictly in JS memory (never localStorage or sessionStorage)
let inMemoryAdminToken: string | null = null;
let pendingRestorePromise: Promise<boolean> | null = null;

export function setInMemoryAdminToken(token: string | null): void {
  inMemoryAdminToken = token && token.trim() ? token.trim() : null;
}

export function getInMemoryAdminToken(): string | null {
  return inMemoryAdminToken;
}

export async function tryRestoreGoogleAdminSession(): Promise<boolean> {
  if (pendingRestorePromise) {
    return pendingRestorePromise;
  }

  pendingRestorePromise = (async () => {
    try {
      await auth.authStateReady();
      const user = auth.currentUser;
      if (!user) return false;

      const lastSignInRaw = user.metadata?.lastSignInTime;
      const lastSignInMs = lastSignInRaw ? Date.parse(lastSignInRaw) : 0;
      if (Number.isFinite(lastSignInMs) && lastSignInMs > 0 && Date.now() - lastSignInMs > ADMIN_SESSION_TTL_MS) {
        return false;
      }

      const idToken = await user.getIdToken();
      if (!idToken) return false;

      const res = await fetch('/api/admin/auth/google-session', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ idToken, silentRestore: true }),
      });
      if (!res.ok) return false;

      const data = (await res.json().catch(() => ({}))) as { token?: string };
      if (data.token) {
        setInMemoryAdminToken(data.token);
      }
      return true;
    } catch {
      return false;
    } finally {
      pendingRestorePromise = null;
    }
  })();

  return pendingRestorePromise;
}

export async function adminFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const buildHeaders = () => {
    const headers = new Headers(init.headers);
    if (!headers.has('X-Requested-With')) {
      headers.set('X-Requested-With', 'XMLHttpRequest');
    }
    if (inMemoryAdminToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
    }
    return headers;
  };

  const urlStr = typeof input === 'string' ? input : input.toString();
  const isAuthEndpoint = urlStr.includes('/api/admin/auth/');

  const response = await fetch(input, {
    ...init,
    credentials: 'include',
    cache: 'no-store',
    headers: buildHeaders(),
  });

  if (response.status === 401 && !isAuthEndpoint) {
    const restored = await tryRestoreGoogleAdminSession();
    if (restored) {
      return fetch(input, {
        ...init,
        credentials: 'include',
        cache: 'no-store',
        headers: buildHeaders(),
      });
    }
  }

  return response;
}
