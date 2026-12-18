import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearPocketBaseSession,
  isPocketBaseEnvConfigured,
  refreshPocketBaseAdminSession,
  signInAdminWithPocketBase,
} from '../lib/pocketbaseClient';
import { cmsStore } from '../services/cmsStore';

export type AdminRole = 'Editor' | 'Admin' | 'Super Admin';

export interface VerifiedAdminProfile {
  id: string;
  email: string;
  role: AdminRole;
  displayName: string;
  avatarUrl: string | null;
}

export type AdminAuthStatus =
  | 'loading'
  | 'not_configured'
  | 'unauthenticated'
  | 'unauthorized_role'
  | 'authenticated';

interface AdminAuthContextValue {
  status: AdminAuthStatus;
  adminUser: VerifiedAdminProfile | null;
  accessToken: string | null;
  deniedRole: string | null;
  deniedReason: string | null;
  deniedUserId: string | null;
  deniedDetail: string | null;
  errorMessage: string | null;
  serverConfigured: boolean | null;
  needsKeySetup: boolean;
  envKeyConfigured: boolean;
  signInWithKey: (adminKey: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithStaffCredentials: (
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  setupAdminKey: (adminKey: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminKey: (
    currentKey: string,
    newKey: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const ADMIN_TOKEN_STORAGE_KEY = 'pfd_admin_session_token_v1';

function readStoredAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredAdminToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token && token.trim()) {
      window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token.trim());
    } else {
      window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AdminAuthStatus>('unauthenticated');
  const [adminUser, setAdminUser] = useState<VerifiedAdminProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => readStoredAdminToken());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const [needsKeySetup, setNeedsKeySetup] = useState<boolean>(false);
  const [envKeyConfigured, setEnvKeyConfigured] = useState<boolean>(false);

  const accessTokenRef = useRef<string | null>(accessToken);
  accessTokenRef.current = accessToken;
  const mountedRef = useRef(true);

  const fetchKeyStatus = useCallback(async () => {
    try {
      const res = await fetch('/backend/admin/key-status', { cache: 'no-store' });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        configured?: boolean;
        needsSetup?: boolean;
        envConfigured?: boolean;
      };
      if (mountedRef.current) {
        setServerConfigured(Boolean(data.configured));
        setNeedsKeySetup(Boolean(data.needsSetup));
        setEnvKeyConfigured(Boolean(data.envConfigured));
      }
      return data;
    } catch {
      return null;
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (isPocketBaseEnvConfigured()) {
      const pbRefresh = await refreshPocketBaseAdminSession();
      if (!mountedRef.current) return;
      if (pbRefresh.ok && pbRefresh.user && pbRefresh.token) {
        writeStoredAdminToken(pbRefresh.token);
        cmsStore.setAuthToken(pbRefresh.token);
        setAccessToken(pbRefresh.token);
        setAdminUser(pbRefresh.user);
        setServerConfigured(true);
        setNeedsKeySetup(false);
        setErrorMessage(null);
        setStatus('authenticated');
        return;
      }
    }

    const statusInfo = await fetchKeyStatus();
    const currentToken = accessTokenRef.current;

    if (!currentToken) {
      if (mountedRef.current) {
        cmsStore.setAuthToken(null);
        setAdminUser(null);
        setStatus('unauthenticated');
      }
      return;
    }

    try {
      const response = await fetch('/backend/admin/session', {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });
      if (!mountedRef.current) return;

      if (response.ok) {
        const data = (await response.json()) as {
          authorized?: boolean;
          user?: VerifiedAdminProfile;
        };
        if (data.authorized && data.user) {
          cmsStore.setAuthToken(currentToken);
          setAdminUser(data.user);
          setErrorMessage(null);
          setStatus('authenticated');
          return;
        }
      }
    } catch {
      // Ignore transient validation error and clear active memory session below
    }

    if (mountedRef.current) {
      writeStoredAdminToken(null);
      cmsStore.setAuthToken(null);
      setAdminUser(null);
      setAccessToken(null);
      setStatus('unauthenticated');
      if (statusInfo) {
        setNeedsKeySetup(Boolean(statusInfo.needsSetup));
      }
    }
  }, [fetchKeyStatus]);

  useEffect(() => {
    mountedRef.current = true;
    const path = typeof window !== 'undefined' ? window.location.pathname || '/' : '/';
    if (accessTokenRef.current) {
      void refreshSession();
    } else if (path === '/admin' || path.startsWith('/admin/')) {
      void fetchKeyStatus();
    }
    return () => {
      mountedRef.current = false;
    };
  }, [fetchKeyStatus, refreshSession]);

  const signInWithKey = useCallback(
    async (adminKey: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = adminKey.trim();
      if (!trimmed) {
        const msg = 'กรุณากรอก KEY ADMIN';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }

      setErrorMessage(null);
      try {
        const res = await fetch('/backend/admin/key-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ adminKey: trimmed }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          user?: VerifiedAdminProfile;
          needsSetup?: boolean;
          message?: string;
        };

        if (!res.ok || !payload.ok || !payload.token || !payload.user) {
          if (payload.needsSetup) {
            setNeedsKeySetup(true);
            setServerConfigured(false);
          }
          const msg = payload.message || 'KEY ADMIN ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }

        writeStoredAdminToken(payload.token);
        cmsStore.setAuthToken(payload.token);
        setAccessToken(payload.token);
        setAdminUser(payload.user);
        setNeedsKeySetup(false);
        setServerConfigured(true);
        setErrorMessage(null);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        const msg = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อตรวจสอบ KEY ADMIN ได้';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    },
    []
  );

  const signInWithStaffCredentials = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = identifier.trim();
      if (!cleanId || !password) {
        const msg = 'กรุณากรอกชื่อผู้ใช้ (หรืออีเมล) และรหัสผ่าน';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }

      setErrorMessage(null);
      if (isPocketBaseEnvConfigured()) {
        const pbRes = await signInAdminWithPocketBase(cleanId, password);
        if (pbRes.ok && pbRes.token && pbRes.user) {
          writeStoredAdminToken(pbRes.token);
          cmsStore.setAuthToken(pbRes.token);
          setAccessToken(pbRes.token);
          setAdminUser(pbRes.user);
          setServerConfigured(true);
          setNeedsKeySetup(false);
          setErrorMessage(null);
          setStatus('authenticated');
          return { ok: true };
        }
        if (!pbRes.unavailable) {
          const msg = pbRes.error || 'ชื่อผู้ใช้ อีเมล หรือรหัสผ่านไม่ถูกต้อง';
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
      }

      try {
        const res = await fetch('/backend/admin/staff-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ identifier: cleanId, password }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          user?: VerifiedAdminProfile;
          message?: string;
        };
        if (!res.ok || !payload.ok || !payload.token || !payload.user) {
          const msg = payload.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        writeStoredAdminToken(payload.token);
        cmsStore.setAuthToken(payload.token);
        setAccessToken(payload.token);
        setAdminUser(payload.user);
        setErrorMessage(null);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        const msg = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อเข้าสู่ระบบทีมงานได้';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    },
    []
  );

  const setupAdminKey = useCallback(
    async (adminKey: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = adminKey.trim();
      if (trimmed.length < 4) {
        const msg = 'กรุณากำหนด KEY ADMIN อย่างน้อย 4 ตัวอักษร';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }

      setErrorMessage(null);
      try {
        const res = await fetch('/backend/admin/key-setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ adminKey: trimmed }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          user?: VerifiedAdminProfile;
          message?: string;
        };

        if (!res.ok || !payload.ok || !payload.token || !payload.user) {
          const msg = payload.message || 'ไม่สามารถตั้งค่า KEY ADMIN ได้';
          setErrorMessage(msg);
          if (res.status === 409) {
            setNeedsKeySetup(false);
            setServerConfigured(true);
          }
          return { ok: false, error: msg };
        }

        writeStoredAdminToken(payload.token);
        cmsStore.setAuthToken(payload.token);
        setAccessToken(payload.token);
        setAdminUser(payload.user);
        setNeedsKeySetup(false);
        setServerConfigured(true);
        setErrorMessage(null);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        const msg = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อตั้งค่า KEY ADMIN ได้';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    },
    []
  );

  const changeAdminKey = useCallback(
    async (currentKey: string, newKey: string): Promise<{ ok: boolean; error?: string }> => {
      const token = accessTokenRef.current;
      if (!token) {
        return { ok: false, error: 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง' };
      }
      try {
        const res = await fetch('/backend/admin/key-change', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
          body: JSON.stringify({
            currentKey: currentKey.trim(),
            newKey: newKey.trim(),
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          message?: string;
        };
        if (!res.ok || !payload.ok || !payload.token) {
          return { ok: false, error: payload.message || 'ไม่สามารถเปลี่ยน KEY ADMIN ได้' };
        }
        writeStoredAdminToken(payload.token);
        cmsStore.setAuthToken(payload.token);
        setAccessToken(payload.token);
        return { ok: true };
      } catch {
        return { ok: false, error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    const currentToken = accessTokenRef.current;
    clearPocketBaseSession();
    writeStoredAdminToken(null);
    cmsStore.setAuthToken(null);
    setAdminUser(null);
    setAccessToken(null);
    setErrorMessage(null);
    setStatus('unauthenticated');
    if (currentToken) {
      try {
        await fetch('/backend/admin/key-logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Ignore signout network errors
      }
    }
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status,
      adminUser,
      accessToken,
      deniedRole: null,
      deniedReason: null,
      deniedUserId: null,
      deniedDetail: null,
      errorMessage,
      serverConfigured,
      needsKeySetup,
      envKeyConfigured,
      signInWithKey,
      signInWithStaffCredentials,
      setupAdminKey,
      changeAdminKey,
      signOut,
      refreshSession,
    }),
    [
      status,
      adminUser,
      accessToken,
      errorMessage,
      serverConfigured,
      needsKeySetup,
      envKeyConfigured,
      signInWithKey,
      signInWithStaffCredentials,
      setupAdminKey,
      changeAdminKey,
      signOut,
      refreshSession,
    ]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
