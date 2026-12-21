import {
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { ModalPortal } from '../ModalPortal';

interface InlineAdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onOpenFullAdminPage: () => void;
}

export function InlineAdminAuthModal({
  isOpen,
  onClose,
  onSuccess,
  onOpenFullAdminPage,
}: InlineAdminAuthModalProps) {
  const {
    status,
    errorMessage,
    serverConfigured,
    needsKeySetup,
    signInWithKey,
    signInWithStaffCredentials,
    setupAdminKey,
    refreshSession,
  } = useAdminAuth();

  const [loginMode, setLoginMode] = useState<'key' | 'staff'>('key');
  const [adminKey, setAdminKey] = useState('');
  const [confirmKey, setConfirmKey] = useState('');
  const [staffIdentifier, setStaffIdentifier] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const hasTriggeredSuccessRef = useRef(false);

  const completeAuthOnce = useCallback(() => {
    if (hasTriggeredSuccessRef.current) return;
    hasTriggeredSuccessRef.current = true;
    onSuccess();
    onClose();
  }, [onSuccess, onClose]);

  useEffect(() => {
    if (!isOpen) {
      hasTriggeredSuccessRef.current = false;
      setLocalError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (serverConfigured === null) {
      void refreshSession();
    }
  }, [isOpen, serverConfigured, refreshSession]);

  useEffect(() => {
    if (!isOpen) return;
    if (status === 'authenticated') {
      completeAuthOnce();
    }
  }, [isOpen, status, completeAuthOnce]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!needsKeySetup && loginMode === 'staff') {
      if (!staffIdentifier.trim() || !staffPassword) {
        setLocalError('กรุณากรอกชื่อผู้ใช้ (หรืออีเมล) และรหัสผ่าน');
        return;
      }
      setSubmitting(true);
      try {
        const res = await signInWithStaffCredentials(staffIdentifier, staffPassword);
        if (res.ok) {
          completeAuthOnce();
        } else if (res.error) {
          setLocalError(res.error);
        }
      } catch (err) {
        setLocalError(
          err instanceof Error && err.message ? err.message : 'ไม่สามารถเข้าสู่ระบบทีมงานได้'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!adminKey.trim()) {
      setLocalError('กรุณากรอก KEY ADMIN');
      return;
    }

    if (needsKeySetup) {
      if (adminKey.trim().length < 4) {
        setLocalError('กรุณากำหนด KEY ADMIN อย่างน้อย 4 ตัวอักษร');
        return;
      }
      if (adminKey.trim() !== confirmKey.trim()) {
        setLocalError('KEY ADMIN ทั้งสองช่องไม่ตรงกัน');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = needsKeySetup
        ? await setupAdminKey(adminKey)
        : await signInWithKey(adminKey);
      if (res.ok) {
        completeAuthOnce();
      } else if (res.error) {
        setLocalError(res.error);
      }
    } catch (err) {
      setLocalError(
        err instanceof Error && err.message
          ? err.message
          : 'เกิดข้อผิดพลาดระหว่างตรวจสอบ KEY ADMIN'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || (status === 'unauthenticated' ? errorMessage : null);

  return (
    <ModalPortal isLocked={isOpen}>
      <div
        className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#120D22]/45 backdrop-blur-md"
        onClick={() => {
          if (!submitting) onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="inline-admin-auth-title"
        data-no-translate
      >
        <div
          className="w-full max-w-md rounded-3xl pfd-glass-modal p-6 sm:p-7 space-y-5 text-[#22212A] dark:text-[#F4F3F8]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#6D4AFF]/15 dark:bg-[#8B6EFF]/20 border border-[#6D4AFF]/30 flex items-center justify-center text-[#6D4AFF] dark:text-[#C5B6FF] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D4AFF] dark:text-[#C5B6FF]">
                  Live Admin Window
                </p>
                <h2
                  id="inline-admin-auth-title"
                  className="text-lg font-bold tracking-tight truncate"
                >
                  {needsKeySetup ? 'ตั้งค่า KEY ADMIN ครั้งแรก' : 'เปิดหน้าต่างแก้ไขบนหน้าเว็บหลัก'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="ปิดหน้าต่างแอดมิน"
              className="w-9 h-9 rounded-xl pfd-glass-btn inline-flex items-center justify-center text-[#5B576C] dark:text-[#C2BCD6] hover:text-[#22212A] dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#5B576C] dark:text-[#B4AFC9]">
            ยืนยันสิทธิ์แอดมินเพื่อเปิดแผงแก้ไขแบบเรียลไทม์บนหน้าเว็บหลักได้ทันที
            แก้ข้อความ รูปภาพ ตารางงาน และเมนูพร้อมดูผลลัพธ์สดโดยไม่ต้องเปลี่ยนหน้า
          </p>

          {!needsKeySetup && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl pfd-glass-subtle">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('key');
                  setLocalError(null);
                }}
                className={`h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  loginMode === 'key'
                    ? 'bg-[#6D4AFF] text-white shadow-sm'
                    : 'text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#22212A] dark:hover:text-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>KEY ADMIN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('staff');
                  setLocalError(null);
                }}
                className={`h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  loginMode === 'staff'
                    ? 'bg-[#6D4AFF] text-white shadow-sm'
                    : 'text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#22212A] dark:hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>ทีมงาน / นักเขียน</span>
              </button>
            </div>
          )}

          {displayError && (
            <div className="rounded-xl border border-red-300/80 dark:border-red-900/60 bg-red-50/90 dark:bg-red-950/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {!needsKeySetup && loginMode === 'staff' ? (
              <>
                <div className="space-y-1">
                  <label
                    htmlFor="inline-staff-id"
                    className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    ชื่อผู้ใช้ (Username) หรือ อีเมล
                  </label>
                  <input
                    id="inline-staff-id"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    value={staffIdentifier}
                    onChange={(e) => setStaffIdentifier(e.target.value)}
                    placeholder="username หรือ email..."
                    disabled={submitting}
                    className="w-full h-10 px-3.5 rounded-xl pfd-glass-input text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inline-staff-pw"
                    className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    รหัสผ่าน
                  </label>
                  <div className="relative">
                    <input
                      id="inline-staff-pw"
                      type={showSecret ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่าน..."
                      disabled={submitting}
                      className="w-full h-10 pl-3.5 pr-10 rounded-xl pfd-glass-input text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((prev) => !prev)}
                      aria-label={showSecret ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-white cursor-pointer"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <label
                    htmlFor="inline-admin-key"
                    className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    {needsKeySetup ? 'กำหนด KEY ADMIN ใหม่' : 'KEY ADMIN'}
                  </label>
                  <div className="relative">
                    <input
                      id="inline-admin-key"
                      type={showSecret ? 'text' : 'password'}
                      autoComplete={needsKeySetup ? 'new-password' : 'current-password'}
                      autoFocus
                      value={adminKey}
                      onChange={(e) => setAdminKey(e.target.value)}
                      placeholder={needsKeySetup ? 'อย่างน้อย 4 ตัวอักษร...' : 'กรอก KEY ADMIN...'}
                      disabled={submitting}
                      className="w-full h-10 pl-3.5 pr-10 rounded-xl pfd-glass-input text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((prev) => !prev)}
                      aria-label={showSecret ? 'ซ่อน KEY ADMIN' : 'แสดง KEY ADMIN'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-white cursor-pointer"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {needsKeySetup && (
                  <div className="space-y-1">
                    <label
                      htmlFor="inline-admin-key-confirm"
                      className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                    >
                      ยืนยัน KEY ADMIN อีกครั้ง
                    </label>
                    <input
                      id="inline-admin-key-confirm"
                      type={showSecret ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmKey}
                      onChange={(e) => setConfirmKey(e.target.value)}
                      placeholder="กรอก KEY ADMIN ซ้ำอีกครั้ง..."
                      disabled={submitting}
                      className="w-full h-10 px-3.5 rounded-xl pfd-glass-input text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-xl bg-[#6D4AFF] hover:bg-[#5734E6] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-[#6D4AFF]/25"
            >
              {needsKeySetup ? (
                <KeyRound className="w-4 h-4" />
              ) : loginMode === 'staff' ? (
                <UserCheck className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? 'กำลังตรวจสอบสิทธิ์...'
                  : needsKeySetup
                    ? 'บันทึก KEY และเริ่มแก้ไขหน้าเว็บทันที'
                    : 'เปิดแผงแก้ไขหน้าเว็บทันที'}
              </span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#E6E3EF]/80 dark:border-white/12 flex items-center justify-between gap-2 text-[11px] text-[#5B576C] dark:text-[#B4AFC9]">
            <span>แก้ไขบนหน้าเว็บจริงแบบเรียลไทม์</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullAdminPage();
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline cursor-pointer"
            >
              <span>เปิดหน้า DevMODE เต็ม</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
