import PocketBase from 'pocketbase';
import type { AdminRole, VerifiedAdminProfile } from '../context/AdminAuthContext';

export interface PocketBaseAdminAuthRecord {
  id: string;
  email: string;
  username?: string;
  displayName?: string;
  role?: AdminRole;
  avatar?: string;
  isActive?: boolean;
  collectionName?: string;
  collectionId?: string;
}

const VALID_ROLES = new Set<AdminRole>(['Editor', 'Admin', 'Super Admin']);

let cachedPbClient: PocketBase | null = null;
let cachedBaseUrl = '';
let cachedHealthState: { checkedAt: number; available: boolean } | null = null;

/**
 * Resolves the PocketBase base URL WITHOUT ever appending `/api/`.
 * On Hostinger production (`prizefordice.com`), defaults cleanly to `window.location.origin`
 * unless explicitly overridden via `VITE_POCKETBASE_URL`.
 */
export function resolvePocketBaseBaseUrl(): string {
  const rawEnv =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_POCKETBASE_URL
      ? String(import.meta.env.VITE_POCKETBASE_URL).trim()
      : '';

  if (rawEnv) {
    return rawEnv.replace(/\/+$/, '').replace(/\/api$/i, '');
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return '';
}

export function isPocketBaseEnvConfigured(): boolean {
  const rawEnv =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_POCKETBASE_URL
      ? String(import.meta.env.VITE_POCKETBASE_URL).trim()
      : '';
  if (rawEnv) return true;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    return host === 'prizefordice.com' || host.endsWith('.prizefordice.com');
  }
  return false;
}

export function getPocketBaseClient(): PocketBase | null {
  const baseUrl = resolvePocketBaseBaseUrl();
  if (!baseUrl) return null;

  if (!cachedPbClient || cachedBaseUrl !== baseUrl) {
    cachedBaseUrl = baseUrl;
    cachedPbClient = new PocketBase(baseUrl);
    cachedPbClient.autoCancellation(false);
  }
  return cachedPbClient;
}

export function normalizePocketBaseRole(raw: unknown): AdminRole | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (VALID_ROLES.has(trimmed as AdminRole)) {
    return trimmed as AdminRole;
  }
  const lower = trimmed.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (lower === 'editor') return 'Editor';
  if (lower === 'admin') return 'Admin';
  if (lower === 'super admin' || lower === 'superadmin') return 'Super Admin';
  return null;
}

export function sanitizePlainText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSafeUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeRichTextHtml(rawHtml: unknown): string {
  if (typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<(iframe|object|embed|form|meta|link)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Cold-start resilient read wrapper for Hostinger Managed PocketBase.
 * Performs bounded retries with exponential backoff + jitter ONLY on safe idempotent reads.
 */
export async function withPocketBaseReadRetry<T>(
  operation: () => Promise<T>,
  options?: { maxRetries?: number; timeoutMs?: number }
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 2;
  const timeoutMs = options?.timeoutMs ?? 12_000;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const result = await Promise.race([
        operation(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('POCKETBASE_READ_TIMEOUT')), timeoutMs)
        ),
      ]);
      return result;
    } catch (err) {
      lastErr = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const msg = err instanceof Error ? err.message : String(err || '');
      const retryable =
        status === 0 ||
        status === 408 ||
        status === 429 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        /timeout|network|fetch/i.test(msg);
      if (!retryable || attempt >= maxRetries) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 220);
      const delayMs = 550 * Math.pow(2, attempt) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('POCKETBASE_READ_FAILED');
}

export async function probePocketBaseHealth(force = false): Promise<{
  available: boolean;
  latencyMs: number;
  baseUrl: string;
}> {
  const baseUrl = resolvePocketBaseBaseUrl();
  if (!baseUrl) {
    return { available: false, latencyMs: 0, baseUrl: '' };
  }
  const now = Date.now();
  if (!force && cachedHealthState && now - cachedHealthState.checkedAt < 25_000) {
    return { available: cachedHealthState.available, latencyMs: 0, baseUrl };
  }
  const start = performance.now ? performance.now() : Date.now();
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      cache: 'no-store',
      signal:
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(4500)
          : undefined,
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const ok = res.ok && ct.includes('application/json');
    cachedHealthState = { checkedAt: now, available: ok };
    const end = performance.now ? performance.now() : Date.now();
    return { available: ok, latencyMs: Math.max(1, Math.round(end - start)), baseUrl };
  } catch {
    cachedHealthState = { checkedAt: now, available: false };
    return { available: false, latencyMs: 0, baseUrl };
  }
}

export function getPocketBaseFileUrl(
  record: Record<string, unknown> | null | undefined,
  fileName: string,
  thumb?: string
): string {
  if (!record || !fileName) return '';
  const pb = getPocketBaseClient();
  if (!pb) return '';
  try {
    return pb.files.getURL(record as { [key: string]: unknown }, fileName, thumb ? { thumb } : undefined);
  } catch {
    return '';
  }
}

export function mapPocketBaseAdminRecord(
  record: Record<string, unknown> | null | undefined
): VerifiedAdminProfile | null {
  if (!record || typeof record !== 'object') return null;
  if (record.isActive === false) return null;
  const role = normalizePocketBaseRole(record.role);
  if (!role) return null;
  const id = typeof record.id === 'string' ? record.id : '';
  const email = typeof record.email === 'string' ? record.email : '';
  if (!id || !email) return null;
  const displayName =
    typeof record.displayName === 'string' && record.displayName.trim()
      ? record.displayName.trim()
      : typeof record.username === 'string' && record.username.trim()
        ? record.username.trim()
        : email;
  const avatarFile = typeof record.avatar === 'string' ? record.avatar.trim() : '';
  const avatarUrl = avatarFile ? getPocketBaseFileUrl(record, avatarFile, '160x160') : null;

  return {
    id,
    email,
    role,
    displayName,
    avatarUrl,
  };
}

export async function signInAdminWithPocketBase(
  identifier: string,
  password: string
): Promise<{
  ok: boolean;
  user?: VerifiedAdminProfile;
  token?: string;
  error?: string;
  unavailable?: boolean;
}> {
  const pb = getPocketBaseClient();
  if (!pb) {
    return { ok: false, unavailable: true, error: 'PocketBase client is not configured.' };
  }

  try {
    const authData = await pb.collection('admins').authWithPassword(identifier.trim(), password);
    const mapped = mapPocketBaseAdminRecord(authData.record as unknown as Record<string, unknown>);
    if (!mapped) {
      pb.authStore.clear();
      return {
        ok: false,
        error: 'บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ หรือถูกปิดการใช้งานชั่วคราว',
      };
    }
    return {
      ok: true,
      user: mapped,
      token: authData.token,
    };
  } catch (err) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : 0;
    if (status === 404 || status === 0) {
      return {
        ok: false,
        unavailable: true,
        error: 'ยังไม่พบ PocketBase Auth Endpoint ในสภาพแวดล้อมนี้',
      };
    }
    if (status === 400 || status === 401 || status === 403) {
      return {
        ok: false,
        error: 'อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง',
      };
    }
    return {
      ok: false,
      unavailable: status >= 500,
      error: 'ไม่สามารถเชื่อมต่อระบบยืนยันตัวตน PocketBase ได้ในขณะนี้',
    };
  }
}

export async function refreshPocketBaseAdminSession(): Promise<{
  ok: boolean;
  user?: VerifiedAdminProfile;
  token?: string;
}> {
  const pb = getPocketBaseClient();
  if (!pb || !pb.authStore.isValid || !pb.authStore.record) {
    return { ok: false };
  }
  const col = (pb.authStore.record as { collectionName?: string }).collectionName;
  if (col && col !== 'admins') {
    return { ok: false };
  }
  try {
    const refreshed = await withPocketBaseReadRetry(() => pb.collection('admins').authRefresh(), {
      maxRetries: 1,
      timeoutMs: 8000,
    });
    const mapped = mapPocketBaseAdminRecord(refreshed.record as unknown as Record<string, unknown>);
    if (!mapped) {
      pb.authStore.clear();
      return { ok: false };
    }
    return {
      ok: true,
      user: mapped,
      token: refreshed.token,
    };
  } catch {
    return { ok: false };
  }
}

export function clearPocketBaseSession(): void {
  const pb = getPocketBaseClient();
  if (pb) {
    pb.authStore.clear();
  }
}

export function isPocketBaseAdminAuthenticated(): boolean {
  const pb = getPocketBaseClient();
  if (!pb || !pb.authStore.isValid || !pb.authStore.record) return false;
  const col = (pb.authStore.record as { collectionName?: string }).collectionName;
  return !col || col === 'admins';
}
