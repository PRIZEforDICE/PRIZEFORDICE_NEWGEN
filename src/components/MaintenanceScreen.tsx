import {
  AlertCircle,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LOCKED_COPYRIGHT, SiteSettings } from '../types/cms';
import { resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';
import { DiceMark } from './DiceMark';

interface MaintenanceScreenProps {
  settings: SiteSettings;
  isDark: boolean;
  onToggleTheme: () => void;
  onEnterAdminPreview: () => void;
  onNavigateAdmin: () => void;
  onNavigateAdminLogin: () => void;
}

export function MaintenanceScreen({
  settings,
  isDark,
  onToggleTheme,
  onEnterAdminPreview,
  onNavigateAdmin,
  onNavigateAdminLogin,
}: MaintenanceScreenProps) {
  const { lang, setLang, isEn } = useLanguage();
  const {
    status,
    adminUser,
    errorMessage,
    serverConfigured,
    needsKeySetup,
    signInWithKey,
    setupAdminKey,
    refreshSession,
  } = useAdminAuth();

  const maintenance = settings.maintenanceMode;

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [confirmKey, setConfirmKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copyrightTapCount, setCopyrightTapCount] = useState<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });

  const isAdminAuthenticated =
    status === 'authenticated' &&
    adminUser !== null &&
    (adminUser.role === 'Editor' ||
      adminUser.role === 'Admin' ||
      adminUser.role === 'Super Admin');

  useEffect(() => {
    if (isAdminModalOpen && serverConfigured === null) {
      void refreshSession();
    }
  }, [isAdminModalOpen, serverConfigured, refreshSession]);

  useEffect(() => {
    if (isAdminModalOpen && isAdminAuthenticated) {
      setIsAdminModalOpen(false);
      onEnterAdminPreview();
    }
  }, [isAdminModalOpen, isAdminAuthenticated, onEnterAdminPreview]);

  useEffect(() => {
    if (!isAdminModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAdminModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdminModalOpen]);

  const handleAdminButtonClick = () => {
    if (isAdminAuthenticated) {
      onEnterAdminPreview();
      return;
    }
    setLocalError(null);
    setIsAdminModalOpen(true);
  };

  const handleSecretCopyrightTap = () => {
    const now = Date.now();
    if (now - copyrightTapCount.lastAt > 2500) {
      setCopyrightTapCount({ count: 1, lastAt: now });
      return;
    }
    const next = copyrightTapCount.count + 1;
    if (next >= 5) {
      setCopyrightTapCount({ count: 0, lastAt: 0 });
      handleAdminButtonClick();
    } else {
      setCopyrightTapCount({ count: next, lastAt: now });
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!adminKey.trim()) {
      setLocalError(isEn ? 'Please enter KEY ADMIN.' : 'กรุณากรอก KEY ADMIN');
      return;
    }
    if (needsKeySetup) {
      if (adminKey.trim().length < 4) {
        setLocalError(
          isEn ? 'KEY ADMIN must be at least 4 characters.' : 'กรุณากำหนด KEY ADMIN อย่างน้อย 4 ตัวอักษร'
        );
        return;
      }
      if (adminKey.trim() !== confirmKey.trim()) {
        setLocalError(isEn ? 'Keys do not match.' : 'KEY ADMIN ทั้งสองช่องไม่ตรงกัน');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = needsKeySetup ? await setupAdminKey(adminKey) : await signInWithKey(adminKey);
      if (!res.ok && res.error) {
        setLocalError(res.error);
      }
    } catch (err) {
      setLocalError(
        err instanceof Error && err.message
          ? err.message
          : 'เกิดข้อผิดพลาดระหว่างเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const titleText =
    maintenance?.title?.trim() || 'ขณะนี้เว็บไซต์ปิดปรับปรุงชั่วคราว';
  const scheduleStatusText =
    maintenance?.completionTimeText?.trim() ||
    'ยังไม่มีกำหนดเปิดให้บริการอย่างเป็นทางการ';
  const descriptionText =
    maintenance?.message?.trim() ||
    'สวัสดีพี่ไพรซ์ทุกคนค้าบ ตอนนี้น้องเว็บไพรซ์ขอแวะปิดปรับปรุงเว็บไซต์ชั่วคราวก่อนนะค้าบ ตอนนี้ยังไม่มีกำหนดกลับมาเปิดให้บริการที่แน่นอน ถ้าพร้อมเปิดให้พี่ ๆ ใช้งานเมื่อไหร่จะรีบแจ้งให้ทราบเลยค้าบ';

  const displayError =
    localError || (status === 'unauthenticated' ? errorMessage : null);

  return (
    <div className="min-h-screen bg-[#F7F7F9] dark:bg-[#0E0D12] text-[#22212A] dark:text-[#F2F1F6] flex flex-col">
      {/* Subtle Top Controls */}
      <header className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-4">
        {(() => {
          const rawLogo =
            settings.websiteLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';
          const baseH = Math.max(24, Math.min(44, (settings.mediaSizing?.headerLogoHeight ?? 44) * 0.68));
          const scale = Math.max(0.6, Math.min(1.5, (settings.mediaSizing?.websiteLogoScale ?? 100) / 100));
          const logoH = Math.round(Math.max(26, Math.min(42, baseH * scale)));
          return (
            <img
              src={resolveTrimmedLogoUrl(rawLogo, 800)}
              alt={settings.websiteName}
              onError={(e) => {
                const el = e.currentTarget;
                const direct = resolveAppAssetUrl(rawLogo);
                if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                  el.dataset.fb = '1';
                  el.src = direct;
                }
              }}
              style={{ height: `${logoH}px` }}
              className="w-auto max-w-[168px] object-contain opacity-95 dark:invert transition-[height] duration-300"
            />
          );
        })()}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
            aria-label={isEn ? 'Switch to Thai' : 'สลับเป็นภาษาอังกฤษ'}
            className="h-8 px-2.5 rounded-lg border border-[#E4E3EA] dark:border-[#25232E] bg-white/80 dark:bg-[#16151D] text-xs font-medium text-[#555362] dark:text-[#B4B1C2] hover:text-[#22212A] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'th' ? 'TH' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            className="w-8 h-8 rounded-lg border border-[#E4E3EA] dark:border-[#25232E] bg-white/80 dark:bg-[#16151D] inline-flex items-center justify-center text-[#555362] dark:text-[#B4B1C2] hover:text-[#22212A] dark:hover:text-white cursor-pointer transition-colors"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Simple Minimal Maintenance Window */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        <section
          aria-labelledby="maintenance-heading"
          className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#15141C] border border-[#E5E4EC] dark:border-[#25232E] p-6 sm:p-9 space-y-6"
        >
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6B6878] dark:text-[#9A96AA]">
              {isEn ? 'Nong Web-PRIZE · Notice' : 'ข้อความจากน้องเว็บไพรซ์'}
            </p>
            <h1
              id="maintenance-heading"
              className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1E1D25] dark:text-[#F4F3F8] leading-snug [text-wrap:balance]"
            >
              {titleText}
            </h1>
            <p className="text-sm font-medium text-[#524E63] dark:text-[#C8C4D8]">
              {scheduleStatusText}
            </p>
          </div>

          <div className="border-t border-[#ECEBF2] dark:border-[#24222D] pt-5">
            <p className="text-sm sm:text-[15px] text-[#4C4959] dark:text-[#B4B1C2] leading-relaxed">
              {descriptionText}
            </p>
          </div>

          {settings.socialLinks.length > 0 && (
            <div className="border-t border-[#ECEBF2] dark:border-[#24222D] pt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6B6878] dark:text-[#9A96AA]">
              <span>{isEn ? 'Updates:' : 'ติดตามข่าวสารได้ที่'}</span>
              {settings.socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#3C394A] dark:text-[#D9D6E6] hover:underline whitespace-nowrap"
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Footer with Hidden 5-Tap Admin Entry */}
      <footer className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-5 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#777584] dark:text-[#9691A8]">
        <p onClick={handleSecretCopyrightTap} className="select-none">
          {LOCKED_COPYRIGHT}
        </p>
        <div className="flex items-center gap-2">
          <p>
            {isEn ? 'Contact:' : 'ติดต่อ:'}{' '}
            <a
              href={`mailto:${settings.contactEmail || 'contact@prizefordice.com'}`}
              className="text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline"
            >
              {settings.contactEmail || 'contact@prizefordice.com'}
            </a>
          </p>
          {isAdminAuthenticated && (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={onEnterAdminPreview}
                className="text-[10px] font-normal text-[#777584]/45 dark:text-[#9691A8]/40 hover:text-[#777584]/90 dark:hover:text-[#9691A8]/85 cursor-pointer transition-colors"
              >
                · {isEn ? 'Preview Site' : 'เข้าดูตัวอย่างเว็บ'}
              </button>
              <button
                type="button"
                onClick={onNavigateAdmin}
                aria-label="Admin Dashboard"
                className="text-[10px] font-normal text-[#777584]/45 dark:text-[#9691A8]/40 hover:text-[#777584]/90 dark:hover:text-[#9691A8]/85 cursor-pointer transition-colors"
              >
                · Dashboard
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Admin Verification Modal */}
      {isAdminModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-preview-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsAdminModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={resolveTrimmedLogoUrl('/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png', 480)}
                  alt="DevMODE"
                  className="w-16 h-10 rounded-xl object-contain p-1.5 bg-white/80 dark:bg-white/10 dark:invert shrink-0"
                />
                <div>
                  <h2
                    id="admin-preview-modal-title"
                    className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    {isEn ? 'Admin Preview Sign In' : 'เข้าสู่ระบบแอดมินเพื่อดูเว็บไซต์ก่อน'}
                  </h2>
                  <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                    {isEn
                      ? 'Restricted to Admin and Super Admin accounts'
                      : 'สงวนสิทธิ์สำหรับผู้ดูแลระบบระดับ Admin และ Super Admin'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(false)}
                aria-label={isEn ? 'Close dialog' : 'ปิดหน้าต่าง'}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-[#F4F3F8] hover:bg-[#F7F7FA] dark:hover:bg-[#1E1A2D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {status === 'loading' && (
              <div className="rounded-xl border border-[#E6E3EF] dark:border-[#282438] bg-[#FAF9FD] dark:bg-[#100E18] p-4 flex items-center gap-3 text-xs text-[#5E5B6B] dark:text-[#A19DB2]">
                <DiceMark className="w-5 h-5 text-[#6D4AFF]" pips={6} />
                <span>
                  {isEn
                    ? 'Checking active admin session...'
                    : 'กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...'}
                </span>
              </div>
            )}

            {displayError && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{displayError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="maintenance-admin-key"
                  className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                >
                  {needsKeySetup
                    ? isEn
                      ? 'Set Custom KEY ADMIN'
                      : 'กำหนด KEY ADMIN ใหม่'
                    : 'KEY ADMIN'}
                </label>
                <div className="relative">
                  <input
                    id="maintenance-admin-key"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={needsKeySetup ? 'new-password' : 'current-password'}
                    value={adminKey}
                    onChange={(e) => setAdminKey(e.target.value)}
                    placeholder={needsKeySetup ? 'อย่างน้อย 4 ตัวอักษร...' : 'กรอก KEY ADMIN...'}
                    disabled={submitting}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#F7F7FA] dark:bg-[#100E18] border border-[#E6E3EF] dark:border-[#282438] text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF] focus:ring-2 focus:ring-[#6D4AFF]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'ซ่อน KEY ADMIN' : 'แสดง KEY ADMIN'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-[#F4F3F8] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {needsKeySetup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="maintenance-admin-key-confirm"
                    className="block text-xs font-medium text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    {isEn ? 'Confirm KEY ADMIN' : 'ยืนยัน KEY ADMIN อีกครั้ง'}
                  </label>
                  <input
                    id="maintenance-admin-key-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmKey}
                    onChange={(e) => setConfirmKey(e.target.value)}
                    placeholder="กรอก KEY ADMIN ซ้ำอีกครั้ง..."
                    disabled={submitting}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F7FA] dark:bg-[#100E18] border border-[#E6E3EF] dark:border-[#282438] text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#777584] focus:outline-none focus:border-[#6D4AFF] focus:ring-2 focus:ring-[#6D4AFF]/15"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#6D4AFF] hover:bg-[#5734E6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? isEn
                      ? 'Verifying...'
                      : 'กำลังตรวจสอบสิทธิ์...'
                    : needsKeySetup
                      ? isEn
                        ? 'Save KEY ADMIN & Preview'
                        : 'บันทึก KEY ADMIN และเข้าดูเว็บไซต์'
                      : isEn
                        ? 'Sign In & Preview Website'
                        : 'ยืนยัน KEY ADMIN และเข้าดูเว็บไซต์'}
                </span>
              </button>
            </form>

            <div className="pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsAdminModalOpen(false);
                  onNavigateAdminLogin();
                }}
                className="text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline font-medium cursor-pointer"
              >
                {isEn ? 'Open full /admin/login page' : 'ไปหน้า DevMODE Login (/admin/login)'}
              </button>
              <span className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                Admin · Super Admin
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminMaintenancePreviewBarProps {
  onShowMaintenanceScreen: () => void;
  onNavigateAdmin: () => void;
}

export function AdminMaintenancePreviewBar({
  onShowMaintenanceScreen,
  onNavigateAdmin,
}: AdminMaintenancePreviewBarProps) {
  const { isEn } = useLanguage();

  return (
    <div
      role="region"
      aria-label={isEn ? 'Admin maintenance preview controls' : 'แถบควบคุมโหมดดูตัวอย่างสำหรับแอดมิน'}
      className="fixed bottom-20 right-4 sm:bottom-4 sm:left-4 sm:right-auto z-50 max-w-[calc(100vw-2rem)] rounded-2xl bg-[#161322]/95 dark:bg-[#1B172A]/95 text-white border border-white/15 shadow-xl backdrop-blur-md px-3.5 py-2 flex items-center gap-2.5 text-xs"
    >
      <ShieldCheck className="w-4 h-4 text-[#B9A7FF] shrink-0" />
      <span className="font-medium truncate">
        {isEn ? 'Admin Preview (Maintenance Active)' : 'โหมดแอดมิน · กำลังดูตัวอย่างเว็บไซต์'}
      </span>
      <button
        type="button"
        onClick={onNavigateAdmin}
        className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] hover:bg-[#5734E6] text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        Admin
      </button>
      <button
        type="button"
        onClick={onShowMaintenanceScreen}
        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        {isEn ? 'Maintenance View' : 'หน้าปิดปรับปรุง'}
      </button>
    </div>
  );
}
