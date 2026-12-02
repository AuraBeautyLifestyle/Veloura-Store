import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import type { AdminRole } from '../src/types/store.ts';
import { storeDb } from './storage.ts';

export const SESSION_COOKIE_NAME = 'lilac_admin_session';
export const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const ADMIN_SESSION_MAX_AGE_SECONDS = 24 * 60 * 60; // 86400s

const RUNTIME_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || RUNTIME_SECRET;
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecretHash(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(secret, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface AdminSessionPayload {
  actor: string;
  email: string;
  role: AdminRole;
  exp: number;
}

export function signSessionToken(
  payload: Omit<AdminSessionPayload, 'exp'>,
  expiresAt = Date.now() + ADMIN_SESSION_TTL_MS
): string {
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: expiresAt,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function createAdminSession(payload: Omit<AdminSessionPayload, 'exp'>): {
  token: string;
  expiresAt: number;
} {
  const now = Date.now();
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const token = signSessionToken(payload, expiresAt);
  const tokenHash = hashSessionToken(token);

  const existing = storeDb.getAdminSessions();
  storeDb.saveAdminSessions([
    ...existing,
    {
      id: `sess-${now}-${crypto.randomBytes(4).toString('hex')}`,
      tokenHash,
      actor: payload.actor,
      email: payload.email,
      role: payload.role,
      createdAt: now,
      expiresAt,
      revoked: false,
    },
  ]);

  return { token, expiresAt };
}

export function verifySessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  const tokenHash = hashSessionToken(token);
  const storedSessions = storeDb.getAdminSessions();
  const stored = storedSessions.find((s) => timingSafeEqualStrings(s.tokenHash, tokenHash));

  if (stored) {
    if (stored.revoked || stored.expiresAt <= Date.now()) {
      return null;
    }
    if (!['super_admin', 'manager', 'editor'].includes(stored.role)) {
      return null;
    }
    return {
      actor: stored.actor,
      email: stored.email,
      role: stored.role,
      exp: stored.expiresAt,
    };
  }

  // Fallback HMAC check for stateless/ephemeral edge runtimes
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  if (!timingSafeEqualStrings(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    if (!['super_admin', 'manager', 'editor'].includes(parsed.role)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieValues(
  cookieHeader: string | undefined,
  cookieName: string
): string[] {
  const values: string[] = [];
  if (!cookieHeader) return values;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key !== cookieName) continue;
    const val = part.slice(idx + 1).trim();
    if (!val) continue;
    try {
      values.push(decodeURIComponent(val));
    } catch {
      values.push(val);
    }
  }
  return values;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (forwardedProto.split(',')[0].trim() === 'https') return true;
  const origin = String(req.headers.origin || '').toLowerCase();
  if (origin.startsWith('https://')) return true;
  const referer = String(req.headers.referer || '').toLowerCase();
  return referer.startsWith('https://');
}

export function setSessionCookie(
  req: Request,
  res: Response,
  token: string,
  expiresAt = Date.now() + ADMIN_SESSION_TTL_MS
): void {
  const expiresUtc = new Date(expiresAt).toUTCString();
  const baseAttrs = `Path=/; HttpOnly; Max-Age=${ADMIN_SESSION_MAX_AGE_SECONDS}; Expires=${expiresUtc}`;
  const attrs = isHttpsRequest(req)
    ? `${baseAttrs}; Secure; SameSite=None; Partitioned`
    : `${baseAttrs}; SameSite=Lax`;
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; ${attrs}`);
}

export function clearSessionCookie(req: Request, res: Response): void {
  const baseAttrs = 'Path=/; HttpOnly; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
  const attrs = isHttpsRequest(req)
    ? `${baseAttrs}; Secure; SameSite=None; Partitioned`
    : `${baseAttrs}; SameSite=Lax`;
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; ${attrs}`);
}

export function revokeSessionFromRequest(req: Request): void {
  const cookieTokens = parseCookieValues(req.headers.cookie, SESSION_COOKIE_NAME);
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

  const hashesToRevoke = [...cookieTokens, bearerToken]
    .filter((t): t is string => Boolean(t && t.includes('.')))
    .map((t) => hashSessionToken(t));

  if (hashesToRevoke.length === 0) return;

  const sessions = storeDb.getAdminSessions();
  const updated = sessions.map((s) =>
    hashesToRevoke.some((h) => timingSafeEqualStrings(s.tokenHash, h))
      ? { ...s, revoked: true }
      : s
  );
  storeDb.saveAdminSessions(updated);
}

function normalizeHostPort(hostValue: string): string {
  return hostValue.trim().toLowerCase().replace(/:(80|443)$/, '');
}

export function verifyRequestOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;

  if (!origin) {
    // Allow same-origin requests without Origin header when custom CSRF header or non-cookie flow
    return req.headers['x-requested-with'] === 'XMLHttpRequest' || !req.headers.cookie;
  }

  try {
    const parsedOrigin = new URL(origin);
    const cleanHost = normalizeHostPort(host.split(',')[0] || '');
    if (!cleanHost) return true;
    return normalizeHostPort(parsedOrigin.host) === cleanHost;
  } catch {
    return false;
  }
}

export interface AuthenticatedRequest extends Request {
  adminSession?: AdminSessionPayload;
}

export function getAdminSessionFromRequest(req: Request): AdminSessionPayload | null {
  const cookieTokens = parseCookieValues(req.headers.cookie, SESSION_COOKIE_NAME);
  for (const cookieToken of cookieTokens) {
    const verified = verifySessionToken(cookieToken);
    if (verified) return verified;
  }
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  return verifySessionToken(bearerToken);
}

export function requireAdminRole(allowedRoles?: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'تم رفض الطلب: مصدر الطلب غير مطابق للنطاق.' });
      return;
    }

    const session = getAdminSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول إلى لوحة التحكم.' });
      return;
    }

    if (allowedRoles && !allowedRoles.includes(session.role)) {
      res.status(403).json({ error: 'ليس لديك الصلاحية الكافية لتنفيذ هذا الإجراء.' });
      return;
    }

    req.adminSession = session;
    next();
  };
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 4);
}

export function verifyPasscodeOrHash(passcode: string): boolean {
  const envCode = process.env.ADMIN_PASSCODE?.trim();
  if (envCode && envCode.length >= 4) {
    return timingSafeEqualStrings(passcode, envCode);
  }
  const authState = storeDb.getAuthState();
  if (!authState.passcodeHash) return false;
  return verifySecretHash(passcode, authState.passcodeHash);
}

export async function verifyGoogleIdTokenForAdmin(
  idToken: string,
  options?: { enforceRecentLogin24h?: boolean }
): Promise<{ email: string; name: string; role: AdminRole } | null> {
  const apiKey = firebaseConfig.apiKey;
  if (!apiKey || !idToken) return null;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!response.ok) return null;

  const data = (await response.json()) as {
    users?: Array<{
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
      lastLoginAt?: string;
    }>;
  };
  const user = data.users?.[0];
  if (!user?.email || !user.emailVerified) return null;

  if (options?.enforceRecentLogin24h && user.lastLoginAt) {
    const lastLoginMs = Number(user.lastLoginAt);
    if (Number.isFinite(lastLoginMs) && Date.now() - lastLoginMs > ADMIN_SESSION_TTL_MS) {
      return null;
    }
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  const admins = storeDb.getAdmins();
  const match = admins.find((a) => a.active && a.email.trim().toLowerCase() === normalizedEmail);
  if (!match) return null;

  return {
    email: user.email,
    name: user.displayName || match.name,
    role: match.role,
  };
}
