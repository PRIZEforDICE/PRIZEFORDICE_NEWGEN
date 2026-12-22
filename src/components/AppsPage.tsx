import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  Download,
  Home,
  LayoutGrid,
  Lock,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAContext } from '../context/PWAInstallContext';
import type { InstallPlatform } from '../hooks/usePWAInstall';
import { getAdaptiveLogoClass, resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';

interface AppsPageProps {
  websiteLogo?: string;
  onNavigate: (path: string) => void;
}

export function AppsPage({ websiteLogo, onNavigate }: AppsPageProps) {
  const { isEn } = useLanguage();
  const {
    isStandalone,
    canUseNativePrompt,
    platform,
    isIOSSafari,
    triggerInstall,
  } = usePWAContext();

  const [selectedTab, setSelectedTab] = useState<InstallPlatform>(platform);
  const [copiedLink, setCopiedLink] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);
  const guideSectionRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedTab(platform);
  }, [platform]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const rawLogoSrc =
    websiteLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';

  const handlePrimaryInstall = async () => {
    setInstallMessage(null);
    if (isStandalone) {
      onNavigate('/');
      return;
    }
    if (canUseNativePrompt) {
      const result = await triggerInstall();
      if (result === 'accepted') {
        setInstallMessage(
          isEn
            ? 'App installed! You can launch PRIZE FOR DICE from your Home Screen.'
            : 'ติดตั้งแอปเรียบร้อยแล้ว สามารถเปิดใช้งาน PRIZE FOR DICE จากหน้าจอโฮมได้เลยครับ'
        );
      } else if (result === 'dismissed') {
        setInstallMessage(
          isEn
            ? 'Install prompt closed. You can tap the button again or follow the steps below.'
            : 'ยกเลิกการติดตั้งชั่วคราว สามารถกดปุ่มติดตั้งอีกครั้งหรือดูขั้นตอนด้านล่างได้ครับ'
        );
      }
      return;
    }
    guideSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setInstallMessage(
      isEn
        ? 'Follow the quick steps below for your device to add the app to your Home Screen.'
        : 'ดูขั้นตอนสั้น ๆ ด้านล่างตามรุ่นเครื่องของคุณเพื่อเพิ่มแอปลงหน้าจอโฮมได้เลยครับ'
    );
  };

  const handleCopyShareLink = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/apps`
        : 'https://prizefordice.com/apps';
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback
      try {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      } catch {
        // Ignore copy failure
      }
    }
    setCopiedLink(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedLink(false);
    }, 2200);
  };

  const handleShareNative = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/apps`
        : 'https://prizefordice.com/apps';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'PRIZE FOR DICE App',
          text: isEn
            ? 'Install the PRIZE FOR DICE mobile app for DICE schedules, works, and live updates.'
            : 'ติดตั้งแอป PRIZE FOR DICE เพื่อติดตามตารางงาน ผลงาน และอัปเดตของ DICE แบบเต็มจอ',
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to copy link
      }
    }
    await handleCopyShareLink();
  };

  const features = [
    {
      icon: Smartphone,
      title: isEn ? 'Full-Screen App Experience' : 'เปิดเต็มจอเหมือนแอปจริง',
      desc: isEn
        ? 'No browser address bar. Built with a clean top bar and bottom thumb navigation.'
        : 'ไม่มีแถบเบราว์เซอร์บังจอ มีแถบบนและแท็บนำทางด้านล่างกดง่ายด้วยมือเดียว',
    },
    {
      icon: Bell,
      title: isEn ? 'Synced Alerts & Data' : 'แจ้งเตือนและข้อมูลตรงกับเว็บ',
      desc: isEn
        ? 'Schedule updates, notices, and thumbnails stay matched with the website.'
        : 'อัปเดตตารางงาน ประกาศ และรูปภาพซิงก์ตรงกับหน้าเว็บไซต์ทันที',
    },
    {
      icon: Zap,
      title: isEn ? 'Fast & Offline-Ready' : 'โหลดไว ดูได้แม้เน็ตช้า',
      desc: isEn
        ? 'Smart caching keeps your last-viewed schedules and info accessible smoothly.'
        : 'บันทึกแคชช่วยให้เปิดแอปไวและเรียกดูข้อมูลล่าสุดได้แม้สัญญาณไม่ดี',
    },
    {
      icon: ShieldCheck,
      title: isEn ? 'Lightweight & Free' : 'เบาเครื่อง ฟรี ไม่ต้องโหลดสโตร์',
      desc: isEn
        ? 'No App Store or Play Store required. Uninstall anytime like any regular app.'
        : 'ไม่ต้องผ่าน App Store หรือ Play Store ถอนการติดตั้งได้เหมือนแอปทั่วไป',
    },
  ];

  const faqs = [
    {
      q: isEn
        ? 'Why is it not on the App Store or Play Store?'
        : 'ทำไมไม่มีให้ดาวน์โหลดใน App Store หรือ Play Store?',
      a: isEn
        ? 'PRIZE FOR DICE uses Progressive Web App (PWA) technology, so you can install it directly from your browser with zero store delays, lightweight storage, and instant updates.'
        : 'PRIZE FOR DICE พัฒนาในรูปแบบเว็บแอป (PWA) เพื่อให้ทุกคนติดตั้งได้โดยตรงจากเบราว์เซอร์ ไม่เปลืองพื้นที่เครื่อง และได้รับอัปเดตใหม่ทันทีโดยไม่ต้องคอยกดอัปเดตในสโตร์ครับ',
    },
    {
      q: isEn
        ? 'I opened this link from LINE / IG / X and cannot find Install.'
        : 'เปิดลิงก์จาก LINE, IG หรือ X แล้วไม่เห็นปุ่มเพิ่มลงหน้าจอโฮม?',
      a: isEn
        ? 'In-app browsers restrict installation. Tap the menu icon (⋯ or compass) and choose "Open in Safari" on iPhone or "Open in Chrome" on Android first.'
        : 'เบราว์เซอร์ในแอปโซเชียลจะจำกัดเมนูติดตั้ง ให้กดปุ่มเมนู (⋯ หรือไอคอนเข็มทิศ) แล้วเลือก "เปิดใน Safari" (iPhone) หรือ "เปิดด้วย Chrome" (Android) ก่อนครับ',
    },
    {
      q: isEn ? 'How do I remove the app later?' : 'ถ้าต้องการลบแอปออกต้องทำอย่างไร?',
      a: isEn
        ? 'Long-press the PRIZE FOR DICE icon on your Home Screen and choose Remove / Uninstall just like any other app on your phone.'
        : 'กดค้างที่ไอคอน PRIZE FOR DICE บนหน้าจอโฮม แล้วเลือก "ลบแอป / ถอนการติดตั้ง" ได้เหมือนแอปพลิเคชันทั่วไปเลยครับ',
    },
  ];

  return (
    <section className="pt-20 sm:pt-28 pb-16 sm:pb-24">
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 space-y-8 sm:space-y-12">
        {/* Back button */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#EFEAFF] dark:bg-[#251D40] border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] dark:hover:bg-[#2E2450] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isEn ? 'Back to Home' : 'กลับหน้าหลัก'}</span>
        </button>

        {/* Hero App Showcase Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          {/* Left: App Identity + Primary Install Actions */}
          <div className="lg:col-span-7 rounded-3xl pfd-glass-card p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4 sm:space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-[22px] sm:rounded-[26px] bg-white dark:bg-[#191529] border border-[#E6DFFD] dark:border-white/12 shadow-[0_14px_34px_-12px_rgba(109,74,255,0.35)] overflow-hidden flex items-center justify-center p-2 shrink-0">
                  <img
                    src="/pwa-192x192.png"
                    alt="PRIZE FOR DICE App Icon"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                    {isEn ? 'PRIZE FOR DICE · WEB APP' : 'แอป PRIZE FOR DICE · ติดตั้งฟรี'}
                  </p>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#1F1D29] dark:text-[#F4F3F8] [text-wrap:balance]">
                    {isEn ? 'Get the PRIZE FOR DICE App' : 'ดาวน์โหลดแอป PRIZE FOR DICE'}
                  </h1>
                </div>
              </div>

              <p className="text-sm sm:text-[15px] leading-[1.7] text-[#5B576C] dark:text-[#B4AFC9] max-w-[58ch]">
                {isEn
                  ? 'Install PRIZE FOR DICE on your Home Screen for a fast, full-screen mobile app experience with DICE schedules, works, member profiles, and live synced updates.'
                  : 'ติดตั้ง PRIZE FOR DICE ไว้บนหน้าจอโฮมเพื่อใช้งานแบบเต็มจอเหมือนแอปจริง เช็กตารางงาน ผลงาน ข้อมูลสมาชิก และอัปเดตล่าสุดของ DICE ได้สะดวกและไวกว่าเดิมครับ'}
              </p>

              {/* Clean Unboxed Metadata */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B677E] dark:text-[#A9A3BF]">
                <span>iPhone & iPad</span>
                <span aria-hidden="true">·</span>
                <span>Android</span>
                <span aria-hidden="true">·</span>
                <span>Windows & Mac</span>
                <span aria-hidden="true">·</span>
                <span>{isEn ? 'Free · Lightweight' : 'ฟรี · ไม่เปลืองพื้นที่'}</span>
              </div>
            </div>

            <div className="space-y-3">
              {isStandalone && (
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {isEn
                      ? 'You are already using the installed app.'
                      : 'คุณกำลังใช้งานผ่านแอปที่ติดตั้งแล้ว'}
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrimaryInstall}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-2xl bg-[#6D4AFF] hover:bg-[#5B38EB] active:scale-[0.98] text-white text-sm font-bold shadow-[0_12px_28px_-10px_rgba(109,74,255,0.55)] transition-all cursor-pointer"
                >
                  {isStandalone ? (
                    <>
                      <Home className="w-4 h-4 shrink-0" />
                      <span>{isEn ? 'Open App Home' : 'เปิดหน้าแรกของแอป'}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 shrink-0" />
                      <span>
                        {canUseNativePrompt
                          ? isEn
                            ? 'Install App Now'
                            : 'ติดตั้งแอปทันที'
                          : isEn
                            ? 'See Install Steps'
                            : 'ดูวิธีติดตั้งแอป'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShareNative}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-2xl pfd-glass-btn text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#DFD5FF] cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{isEn ? 'Link Copied' : 'คัดลอกลิงก์แล้ว'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>{isEn ? 'Share / Copy Link' : 'แชร์ / คัดลอกลิงก์'}</span>
                    </>
                  )}
                </button>
              </div>

              {installMessage && (
                <p
                  role="status"
                  className="text-xs text-[#4930A8] dark:text-[#D5C9FF] leading-relaxed"
                >
                  {installMessage}
                </p>
              )}
            </div>
          </div>

          {/* Right: Clean Mobile App Preview Frame */}
          <div className="lg:col-span-5 rounded-3xl pfd-glass-card p-5 sm:p-6 flex items-center justify-center bg-[linear-gradient(155deg,#F4EFFF_0%,#FAF8FF_52%,#EEF5FF_100%)] dark:bg-[linear-gradient(155deg,#17122B_0%,#110E1D_55%,#0F172A_100%)]">
            <div className="w-full max-w-[236px] rounded-[34px] border-[6px] border-[#1E1A2E] dark:border-[#2C2645] bg-white dark:bg-[#0F0C18] shadow-[0_24px_54px_-18px_rgba(32,22,72,0.42)] overflow-hidden">
              {/* Mock Status Notch */}
              <div className="pt-2.5 pb-1.5 flex justify-center bg-white dark:bg-[#0F0C18]">
                <span className="w-16 h-3.5 rounded-full bg-[#1E1A2E] dark:bg-[#2A2442]" />
              </div>

              {/* Mock Native Top Bar */}
              <div className="px-3.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                <img
                  src={resolveTrimmedLogoUrl(rawLogoSrc, 480)}
                  alt="PRIZE FOR DICE"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const direct = resolveAppAssetUrl(rawLogoSrc);
                    if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                      el.dataset.fb = '1';
                      el.src = direct;
                    }
                  }}
                  className={`h-[18px] w-auto max-w-[106px] object-contain ${getAdaptiveLogoClass(rawLogoSrc)}`}
                />
                <Bell className="w-3.5 h-3.5 text-[#545066] dark:text-[#C5BFD9]" />
              </div>

              {/* Mock Mini Feed */}
              <div className="p-3 space-y-2.5 bg-[#F8F6FC] dark:bg-[#13101E]">
                <div className="rounded-xl p-3 bg-gradient-to-br from-[#6D4AFF] to-[#8F70FF] text-white space-y-1">
                  <p className="text-[9px] font-semibold tracking-wider text-white/80">
                    PRIZE FOR DICE
                  </p>
                  <p className="text-[11px] font-bold leading-snug">
                    {isEn ? 'All DICE Updates in One App' : 'ครบทุกเรื่อง DICE ในแอปเดียว'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white dark:bg-[#1B1729] border border-[#EAE5F6] dark:border-white/10 p-2.5 space-y-1">
                    <Calendar className="w-3.5 h-3.5 text-[#6D4AFF] dark:text-[#B9A7FF]" />
                    <p className="text-[10px] font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
                      {isEn ? 'Schedule' : 'ตารางงาน'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#1B1729] border border-[#EAE5F6] dark:border-white/10 p-2.5 space-y-1">
                    <Disc3 className="w-3.5 h-3.5 text-rose-500" />
                    <p className="text-[10px] font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
                      {isEn ? 'Works' : 'ผลงานเพลง'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Mock Native Bottom Tab Bar */}
              <div className="px-2 py-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#0F0C18] grid grid-cols-5 items-center text-center">
                {[
                  { Icon: Home, active: true },
                  { Icon: Calendar, active: false },
                  { Icon: Disc3, active: false },
                  { Icon: Users, active: false },
                  { Icon: LayoutGrid, active: false },
                ].map(({ Icon, active }, idx) => (
                  <div key={idx} className="flex items-center justify-center">
                    <span
                      className={`w-7 h-5 rounded-full flex items-center justify-center ${
                        active
                          ? 'bg-[#EFEAFF] dark:bg-[#2A204C] text-[#6D4AFF] dark:text-[#C4B5FF]'
                          : 'text-[#8C87A0] dark:text-[#78728F]'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>

              {/* Mock Home Indicator */}
              <div className="pt-1 pb-2 flex justify-center bg-white dark:bg-[#0F0C18]">
                <span className="w-16 h-1 rounded-full bg-[#D8D3E6] dark:bg-[#3A3354]" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Paired 2-Column Features Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl pfd-glass-card p-3.5 sm:p-5 space-y-2.5 flex flex-col"
              >
                <div className="w-9 h-9 rounded-xl bg-[#EFEAFF] dark:bg-[#261E42] text-[#6D4AFF] dark:text-[#C0B0FF] flex items-center justify-center shrink-0">
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <h2 className="text-[13px] sm:text-[15px] font-bold text-[#1F1D29] dark:text-[#F4F3F8] leading-snug">
                  {feat.title}
                </h2>
                <p className="text-[11.5px] sm:text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Step-by-Step Platform Installation Guide */}
        <div
          ref={guideSectionRef}
          className="scroll-mt-24 rounded-3xl pfd-glass-card p-4 sm:p-7 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-2xl font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
                {isEn ? 'How to Install' : 'วิธีติดตั้งตามอุปกรณ์'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn
                  ? 'Takes less than 15 seconds — no store login needed.'
                  : 'ใช้เวลาไม่ถึง 15 วินาที ไม่ต้องล็อกอินสโตร์'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? 'Choose device' : 'เลือกอุปกรณ์'}
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#F3EFFF] dark:bg-[#1E1933] border border-[#E4DCFF] dark:border-[#2E264C] sm:min-w-[300px]"
            >
              {(
                [
                  { id: 'ios' as const, label: 'iPhone / iPad' },
                  { id: 'android' as const, label: 'Android' },
                  { id: 'desktop' as const, label: isEn ? 'Desktop' : 'คอมพิวเตอร์' },
                ]
              ).map((tab) => {
                const active = selectedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTab(tab.id)}
                    className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#6D4AFF] text-white shadow-xs'
                        : 'text-[#545066] dark:text-[#A9A3BF] hover:text-[#22212A] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedTab === 'ios' && (
            <div className="space-y-4">
              {platform === 'ios' && !isIOSSafari && (
                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/40 bg-amber-50/95 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                  <span className="font-bold">
                    {isEn ? 'Important: ' : 'สำคัญ: '}
                  </span>
                  {isEn
                    ? 'If you opened this page inside LINE, Instagram, X, or Facebook, tap the menu/compass icon and choose "Open in Safari" first.'
                    : 'หากเปิดจากในแอป LINE, Instagram, X หรือ Facebook ให้แตะเมนู (⋯ หรือไอคอนเข็มทิศ) แล้วเลือก "เปิดใน Safari" ก่อนนะครับ'}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Visual Diagram */}
                <div className="lg:col-span-5 rounded-2xl border border-[#DFD6FF] dark:border-[#342B56] bg-[#FAF8FF] dark:bg-[#191529] p-4 flex flex-col justify-center gap-3">
                  <p className="text-xs font-bold text-[#4930A8] dark:text-[#D5C9FF]">
                    {isEn ? 'Where to tap on Safari' : 'ตำแหน่งปุ่มบน Safari (iPhone)'}
                  </p>
                  <div className="rounded-xl border border-[#E4DEFA] dark:border-[#2C2449] bg-white dark:bg-[#100E18] p-3 space-y-2.5">
                    <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[#F4F3F8] dark:bg-[#1C1829] px-3 py-1.5 text-[11px] text-[#545066] dark:text-[#B9B3CC]">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="font-medium">prizefordice.com/apps</span>
                    </div>
                    <div className="flex items-center justify-between px-2 pt-1 text-[#777584] dark:text-[#A19DB2]">
                      <ChevronLeft className="w-4 h-4 opacity-50" />
                      <ChevronRight className="w-4 h-4 opacity-35" />
                      <div className="flex flex-col items-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold mb-1 whitespace-nowrap">
                          <span>{isEn ? 'Tap Share' : 'กดแชร์'}</span>
                          <ArrowDown className="w-3 h-3" />
                        </span>
                        <div className="w-9 h-9 rounded-xl border-2 border-[#6D4AFF] bg-[#EFEAFF] dark:bg-[#2B204F] text-[#6D4AFF] dark:text-[#D5C9FF] flex items-center justify-center">
                          <Share className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="w-4 h-4 rounded-sm border border-current opacity-40" />
                      <div className="w-4 h-4 rounded-sm border border-current opacity-40" />
                    </div>
                  </div>
                </div>

                {/* Steps */}
                <ol className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-[13px]">
                  {[
                    {
                      n: '1',
                      title: isEn ? 'Open in Safari' : 'เปิดด้วย Safari',
                      body: isEn
                        ? 'Make sure you open prizefordice.com/apps in Apple Safari directly.'
                        : 'แนะนำให้เปิดลิงก์ผ่านแอป Safari โดยตรง ไม่ผ่านแอปโซเชียล',
                    },
                    {
                      n: '2',
                      title: isEn ? 'Tap Share Icon' : 'แตะปุ่ม "แชร์"',
                      body: isEn
                        ? 'Tap the square icon with the upward arrow at the bottom toolbar.'
                        : 'รูปกล่องสี่เหลี่ยมมีลูกศรชี้ขึ้น ตรงแถบด้านล่างของหน้าจอ',
                    },
                    {
                      n: '3',
                      title: isEn ? 'Add to Home Screen' : 'เพิ่มลงในหน้าจอโฮม',
                      body: isEn
                        ? 'Scroll the share sheet and tap "Add to Home Screen".'
                        : 'เลื่อนรายการขึ้น แล้วเลือก "เพิ่มลงในหน้าจอโฮม"',
                      extra: (
                        <span className="inline-flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF]">
                          <PlusSquare className="w-3.5 h-3.5 shrink-0" />
                          <span>Add to Home Screen</span>
                        </span>
                      ),
                    },
                    {
                      n: '4',
                      title: isEn ? 'Tap "Add"' : 'แตะ "เพิ่ม" (Add)',
                      body: isEn
                        ? 'Confirm at the top right. The app icon appears on your Home Screen right away.'
                        : 'กดมุมขวาบน ไอคอนแอป PRIZE FOR DICE จะขึ้นบนหน้าจอทันทีครับ',
                    },
                  ].map((s) => (
                    <li
                      key={s.n}
                      className="rounded-2xl bg-[#F8F6FF] dark:bg-[#1B172A] border border-[#EAE4FF] dark:border-[#2C2545] p-3.5 flex items-start gap-3"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {s.n}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold text-[#1F1D29] dark:text-[#F4F3F8]">{s.title}</p>
                        <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                          {s.body}
                        </p>
                        {s.extra}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {selectedTab === 'android' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 rounded-2xl border border-[#DFD6FF] dark:border-[#342B56] bg-[#FAF8FF] dark:bg-[#191529] p-4 flex flex-col justify-center gap-3">
                <p className="text-xs font-bold text-[#4930A8] dark:text-[#D5C9FF]">
                  {isEn ? 'Where to tap on Chrome' : 'ตำแหน่งปุ่มบน Chrome (Android)'}
                </p>
                <div className="rounded-xl border border-[#E4DEFA] dark:border-[#2C2449] bg-white dark:bg-[#100E18] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 flex items-center gap-1.5 rounded-full bg-[#F4F3F8] dark:bg-[#1C1829] px-3 py-1.5 text-[11px] text-[#545066] dark:text-[#B9B3CC] min-w-0">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="truncate font-medium">prizefordice.com/apps</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl border-2 border-[#6D4AFF] bg-[#EFEAFF] dark:bg-[#2B204F] text-[#6D4AFF] dark:text-[#D5C9FF] flex items-center justify-center shrink-0">
                      <MoreVertical className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold whitespace-nowrap">
                      <ArrowUp className="w-3 h-3" />
                      <span>{isEn ? 'Tap ⋮ top-right' : 'กดจุด 3 จุดมุมขวาบน'}</span>
                    </span>
                  </div>
                </div>
              </div>

              <ol className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-[13px]">
                {[
                  {
                    n: '1',
                    title: isEn ? 'Open in Chrome' : 'เปิดด้วย Google Chrome',
                    body: isEn
                      ? 'If opened in another app, choose "Open in Chrome" (or Edge).'
                      : 'หากเปิดจาก LINE/IG/X ให้เลือก "เปิดด้วย Chrome" ก่อนนะครับ',
                  },
                  {
                    n: '2',
                    title: isEn ? 'Tap ⋮ Menu' : 'แตะปุ่ม ⋮ มุมขวาบน',
                    body: isEn
                      ? 'Tap the three dots next to the address bar.'
                      : 'แตะจุดสามจุดด้านข้างช่อง URL ด้านบนของเบราว์เซอร์',
                  },
                  {
                    n: '3',
                    title: isEn ? 'Select "Install app"' : 'เลือก "ติดตั้งแอป"',
                    body: isEn
                      ? 'Or choose "Add to Home screen" from the menu list.'
                      : 'หรือเลือก "เพิ่มลงในหน้าจอหลัก" จากเมนูที่เปิดขึ้นมา',
                  },
                  {
                    n: '4',
                    title: isEn ? 'Confirm Install' : 'กดยืนยันติดตั้ง',
                    body: isEn
                      ? 'Wait a few seconds and launch PRIZE FOR DICE from your app drawer.'
                      : 'รอสักครู่ ไอคอนแอป PRIZE FOR DICE จะขึ้นบนหน้าจอทันทีครับ',
                  },
                ].map((s) => (
                  <li
                    key={s.n}
                    className="rounded-2xl bg-[#F8F6FF] dark:bg-[#1B172A] border border-[#EAE4FF] dark:border-[#2C2545] p-3.5 flex items-start gap-3"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {s.n}
                    </span>
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-bold text-[#1F1D29] dark:text-[#F4F3F8]">{s.title}</p>
                      <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                        {s.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {selectedTab === 'desktop' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 rounded-2xl border border-[#DFD6FF] dark:border-[#342B56] bg-[#FAF8FF] dark:bg-[#191529] p-4 flex flex-col justify-center gap-3">
                <p className="text-xs font-bold text-[#4930A8] dark:text-[#D5C9FF]">
                  {isEn ? 'Chrome / Edge Address Bar' : 'แถบที่อยู่บน Chrome / Edge'}
                </p>
                <div className="rounded-xl border border-[#E4DEFA] dark:border-[#2C2449] bg-white dark:bg-[#100E18] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-full bg-[#F4F3F8] dark:bg-[#1C1829] px-3 py-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#545066] dark:text-[#B9B3CC] min-w-0">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="truncate font-medium">https://prizefordice.com/apps</span>
                    </div>
                    <div className="w-7 h-7 rounded-lg border-2 border-[#6D4AFF] bg-[#EFEAFF] dark:bg-[#2B204F] text-[#6D4AFF] dark:text-[#D5C9FF] flex items-center justify-center shrink-0">
                      <Monitor className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold whitespace-nowrap">
                      <ArrowUp className="w-3 h-3" />
                      <span>{isEn ? 'Click Install icon' : 'คลิกไอคอนติดตั้ง'}</span>
                    </span>
                  </div>
                </div>
              </div>

              <ol className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-[13px]">
                <li className="rounded-2xl bg-[#F8F6FF] dark:bg-[#1B172A] border border-[#EAE4FF] dark:border-[#2C2545] p-4 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    1
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
                      Chrome / Edge (Windows & Mac)
                    </p>
                    <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                      {isEn
                        ? 'Click the install icon at the right edge of the URL bar, or open menu ⋮ > Install PRIZE FOR DICE.'
                        : 'คลิกไอคอนติดตั้งด้านขวาของช่อง URL หรือเปิดเมนู ⋮ > ติดตั้งแอป PRIZE FOR DICE'}
                    </p>
                  </div>
                </li>
                <li className="rounded-2xl bg-[#F8F6FF] dark:bg-[#1B172A] border border-[#EAE4FF] dark:border-[#2C2545] p-4 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    2
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
                      Safari (macOS)
                    </p>
                    <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                      {isEn
                        ? 'Select File > Add to Dock... from the top menu bar, then click Add.'
                        : 'เลือกเมนู File > Add to Dock... จากแถบด้านบน แล้วกด Add เพื่อวางบน Dock ครับ'}
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Concise FAQ */}
        <div className="space-y-3">
          <h2 className="text-base sm:text-xl font-bold text-[#1F1D29] dark:text-[#F4F3F8]">
            {isEn ? 'Common Questions' : 'คำถามที่พบบ่อย'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl pfd-glass-card p-4 sm:p-5 space-y-1.5"
              >
                <h3 className="text-[13px] sm:text-sm font-bold text-[#1F1D29] dark:text-[#F4F3F8] leading-snug">
                  {item.q}
                </h3>
                <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
