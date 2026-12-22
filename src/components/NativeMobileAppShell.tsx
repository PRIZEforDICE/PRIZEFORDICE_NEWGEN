import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Disc3,
  FileText,
  Globe,
  Home,
  Info,
  LayoutGrid,
  Mail,
  Map,
  Megaphone,
  Moon,
  Newspaper,
  Puzzle,
  RefreshCw,
  Search,
  Share2,
  Shield,
  Sun,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, useLanguage } from '../context/LanguageContext';
import { cmsStore } from '../services/cmsStore';
import { loadEnTranslationsModule } from '../services/contentRepository';
import {
  LOCKED_COPYRIGHT,
  NewsItem,
  NotificationCenterConfig,
  ScheduleEvent,
  SiteSettings,
  SystemNoticeItem,
  TodayUpdateItem,
} from '../types/cms';
import {
  getAdaptiveLogoClass,
  resolveAppAssetUrl,
  resolveOptimizedImageUrl,
  resolveTrimmedLogoUrl,
} from '../utils/assetUrl';
import {
  buildNotificationFeed,
  readStoredNotifIds,
  subscribeReadNotifIds,
  writeStoredNotifIds,
} from '../utils/notifications';
import { useBodyScrollLock } from './ModalPortal';

interface NativeMobileAppShellProps {
  currentPath: string;
  settings: SiteSettings;
  todayUpdates?: TodayUpdateItem[];
  news?: NewsItem[];
  schedules?: ScheduleEvent[];
  systemNotices?: SystemNoticeItem[];
  notificationConfig?: NotificationCenterConfig;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onNavigatePage: (href: string, targetId?: string) => void;
}

const SPLASH_SEEN_KEY = 'pfd_native_splash_seen_v1';

function triggerHaptic(ms = 6) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}

function getPageTitle(pathname: string, isEn: boolean): string {
  if (pathname === '/schedule' || pathname.startsWith('/schedule/')) {
    return isEn ? 'Schedule' : 'ตารางงาน';
  }
  if (pathname === '/works/music') return isEn ? 'Music' : 'ผลงานเพลง';
  if (pathname === '/works/albums') return isEn ? 'Albums' : 'อัลบั้ม';
  if (pathname === '/works' || pathname.startsWith('/works/')) return isEn ? 'Works' : 'ผลงาน';
  if (pathname === '/dice/members') return isEn ? 'DICE Members' : 'สมาชิก DICE';
  if (pathname === '/dice/information' || pathname === '/dice/history' || pathname === '/information') {
    return isEn ? 'DICE History' : 'ประวัติและข้อมูล';
  }
  if (pathname === '/dice/about' || pathname === '/dice/meaning') {
    return isEn ? 'About DICE' : 'ความหมายของ DICE';
  }
  if (pathname === '/dice' || pathname.startsWith('/dice/')) return 'DICE';
  if (pathname === '/roadmap') return isEn ? 'DICE Roadmap' : 'เส้นทางของ DICE';
  if (pathname === '/prize-guide') return isEn ? 'PRIZE Guide' : 'คู่มือไพรซ์';
  if (pathname === '/fanbase' || pathname === '/fanbases') return isEn ? 'Fanbases' : 'ฐานแฟนคลับ';
  if (pathname === '/fanchant') return isEn ? 'Fanchant' : 'แฟนแชนท์';
  if (pathname === '/extension' || pathname.startsWith('/extension/')) {
    return isEn ? 'Extensions' : 'ส่วนเสริม & ชาร์ต';
  }
  if (pathname === '/search') return isEn ? 'Search' : 'ค้นหา';
  if (pathname === '/apps' || pathname === '/app') return isEn ? 'Get App' : 'ดาวน์โหลดแอป';
  if (pathname === '/about') return isEn ? 'About' : 'เกี่ยวกับเว็บ';
  if (pathname === '/contact') return isEn ? 'Contact' : 'ติดต่อเรา';
  if (pathname === '/help') return isEn ? 'Help' : 'ช่วยเหลือ';
  if (pathname === '/status') return isEn ? 'Status' : 'สถานะระบบ';
  if (pathname === '/terms' || pathname === '/terms-of-service') return isEn ? 'Terms' : 'ข้อกำหนด';
  if (pathname === '/privacy' || pathname === '/privacy-policy') return isEn ? 'Privacy' : 'ความเป็นส่วนตัว';
  if (pathname === '/disclaimer') return isEn ? 'Disclaimer' : 'ข้อจำกัดความรับผิด';
  if (pathname === '/copyright' || pathname === '/copyright-policy') return isEn ? 'Copyright' : 'ลิขสิทธิ์';
  if (pathname === '/blog' || pathname === '/news') return 'BLOG';
  return 'PRIZE FOR DICE';
}

export function NativeMobileAppShell({
  currentPath,
  settings,
  todayUpdates = [],
  news = [],
  schedules = [],
  systemNotices = [],
  notificationConfig,
  isDark,
  onToggleTheme,
  onOpenSearch,
  onNavigatePage,
}: NativeMobileAppShellProps) {
  const { lang, setLang, isEn, preloadLanguage } = useLanguage();

  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLangExpanded, setIsLangExpanded] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => readStoredNotifIds());
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);
  const [edgeSwipeProgress, setEdgeSwipeProgress] = useState(0);
  const [isSharedLink, setIsSharedLink] = useState(false);
  const moreDragControls = useDragControls();
  const notifDragControls = useDragControls();
  const pullStartYRef = useRef<number | null>(null);
  const pullArmedRef = useRef(false);
  const edgeSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const edgeSwipeProgressRef = useRef(0);
  const isHomeRef = useRef(currentPath === '/');
  const isMoreOpenRef = useRef(isMoreOpen);
  const isNotifOpenRef = useRef(isNotifOpen);
  const isRefreshingRef = useRef(isRefreshing);
  const handleBackRef = useRef<() => void>(() => {});
  const triggerRefreshRef = useRef<(silentToast?: boolean) => Promise<void>>(async () => {});
  const toastTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  isHomeRef.current = currentPath === '/';
  isMoreOpenRef.current = isMoreOpen;
  isNotifOpenRef.current = isNotifOpen;
  isRefreshingRef.current = isRefreshing;

  useBodyScrollLock(isMoreOpen || isNotifOpen);

  const showToast = (message: string) => {
    setRefreshToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setRefreshToast(null);
    }, 1800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
    };
  }, []);

  const triggerManualRefresh = async (silentToast = false) => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    triggerHaptic(8);
    try {
      await cmsStore.hydrateFromServer({ force: true });
      if (!silentToast) {
        showToast(isEn ? 'Updated just now' : 'อัปเดตข้อมูลล่าสุดแล้ว');
      }
    } catch {
      if (!silentToast) {
        showToast(isEn ? 'Could not refresh' : 'ไม่สามารถอัปเดตได้ในขณะนี้');
      }
    } finally {
      window.setTimeout(() => setIsRefreshing(false), 380);
    }
  };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void cmsStore.hydrateFromServer({ force: true });
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    try {
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // Ignore sessionStorage errors
    }
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  useEffect(() => {
    setIsMoreOpen(false);
    setIsNotifOpen(false);
    setIsLangExpanded(false);
  }, [currentPath]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMoreOpen(false);
        setIsNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isNotifBellEnabled = notificationConfig?.enabled ?? true;
  const notifHeaderTitle = isEn
    ? notificationConfig?.headerTitleEn?.trim() || 'Updates & Reminders'
    : notificationConfig?.headerTitle?.trim() || 'แจ้งเตือนและอัปเดตล่าสุด';

  const notifications = useMemo(
    () =>
      buildNotificationFeed({
        config: notificationConfig,
        todayUpdates,
        schedules,
        news,
        systemNotices,
        isEn,
      }),
    [notificationConfig, todayUpdates, news, schedules, systemNotices, isEn]
  );

  const readSet = useMemo(() => new Set(readNotifIds), [readNotifIds]);
  const unreadCount = useMemo(
    () => notifications.filter((item) => !readSet.has(item.id)).length,
    [notifications, readSet]
  );

  useEffect(() => {
    return subscribeReadNotifIds((ids) => {
      setReadNotifIds(ids);
    });
  }, []);

  const markNotifRead = (id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      return writeStoredNotifIds([...prev, id]);
    });
  };

  const markAllNotifsRead = () => {
    const next = writeStoredNotifIds([...readNotifIds, ...notifications.map((n) => n.id)]);
    setReadNotifIds(next);
  };

  const isHome = currentPath === '/';
  const pageTitle = getPageTitle(currentPath, isEn);
  const rawLogoSrc =
    settings.websiteLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';

  const handleTabPress = (targetPath: string) => {
    triggerHaptic(6);
    setIsMoreOpen(false);
    setIsNotifOpen(false);

    const isSameTab =
      targetPath === '/'
        ? currentPath === '/'
        : currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);

    if (isSameTab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    onNavigatePage(targetPath);
  };

  const handleSheetNavigate = (href: string, targetId?: string) => {
    triggerHaptic(5);
    setIsMoreOpen(false);
    setIsNotifOpen(false);
    onNavigatePage(href, targetId);
  };

  const handleBack = () => {
    triggerHaptic(5);
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
      window.history.back();
    } else if (window.history.length > 2) {
      window.history.back();
    } else {
      onNavigatePage('/');
    }
  };

  const handleShareApp = async () => {
    triggerHaptic(6);
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/apps`
        : 'https://prizefordice.com/apps';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'PRIZE FOR DICE',
          text: isEn
            ? 'Install PRIZE FOR DICE for schedules, works & updates.'
            : 'ติดตั้งแอป PRIZE FOR DICE เพื่อติดตามตารางงาน ผลงาน และอัปเดตของ DICE',
          url: shareUrl,
        });
        return;
      } catch {
        // Ignore user cancel or fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsSharedLink(true);
      showToast(isEn ? 'App link copied' : 'คัดลอกลิงก์แอปแล้ว');
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => {
        shareTimerRef.current = null;
        setIsSharedLink(false);
      }, 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  handleBackRef.current = handleBack;
  triggerRefreshRef.current = triggerManualRefresh;

  // Native Pull-to-Refresh + Left-Edge Swipe-Back Gestures (stable single binding)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const PULL_THRESHOLD = 72;
    const EDGE_WIDTH = 22;

    const onTouchStart = (e: TouchEvent) => {
      if (isMoreOpenRef.current || isNotifOpenRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!isHomeRef.current && touch.clientX <= EDGE_WIDTH) {
        edgeSwipeStartRef.current = { x: touch.clientX, y: touch.clientY };
        edgeSwipeProgressRef.current = 0;
        return;
      }
      if (window.scrollY <= 0 && !isRefreshingRef.current) {
        pullStartYRef.current = touch.clientY;
        pullArmedRef.current = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isMoreOpenRef.current || isNotifOpenRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];

      if (edgeSwipeStartRef.current) {
        const dx = touch.clientX - edgeSwipeStartRef.current.x;
        const dy = Math.abs(touch.clientY - edgeSwipeStartRef.current.y);
        if (dx > 12 && dy < 44) {
          const next = Math.min(1, dx / 92);
          edgeSwipeProgressRef.current = next;
          setEdgeSwipeProgress(next);
        } else if (dy > 52) {
          edgeSwipeStartRef.current = null;
          edgeSwipeProgressRef.current = 0;
          setEdgeSwipeProgress(0);
        }
        return;
      }

      if (pullStartYRef.current === null) return;
      if (window.scrollY > 2) {
        pullStartYRef.current = null;
        setPullDistance(0);
        return;
      }
      const deltaY = touch.clientY - pullStartYRef.current;
      if (deltaY > 10) {
        const damped = Math.min(86, (deltaY - 10) * 0.48);
        setPullDistance(damped);
        if (damped >= PULL_THRESHOLD * 0.72 && !pullArmedRef.current) {
          pullArmedRef.current = true;
          triggerHaptic(5);
        }
      } else {
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      if (edgeSwipeStartRef.current) {
        const shouldBack = edgeSwipeProgressRef.current >= 0.72;
        edgeSwipeStartRef.current = null;
        edgeSwipeProgressRef.current = 0;
        setEdgeSwipeProgress(0);
        if (shouldBack) {
          handleBackRef.current();
        }
        return;
      }

      if (pullStartYRef.current !== null) {
        const shouldRefresh = pullArmedRef.current;
        pullStartYRef.current = null;
        pullArmedRef.current = false;
        setPullDistance(0);
        if (shouldRefresh) {
          void triggerRefreshRef.current(false);
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const handleSheetDragEnd =
    (closeFn: () => void) => (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.y > 90 || info.velocity.y > 520) {
        closeFn();
      }
    };

  const activeTabId = useMemo(() => {
    if (isMoreOpen) return 'more';
    if (currentPath === '/') return 'home';
    if (currentPath === '/schedule' || currentPath.startsWith('/schedule/')) return 'schedule';
    if (currentPath === '/works' || currentPath.startsWith('/works/')) return 'works';
    if (
      currentPath === '/dice' ||
      currentPath.startsWith('/dice/') ||
      currentPath === '/information'
    ) {
      return 'dice';
    }
    return 'more';
  }, [currentPath, isMoreOpen]);

  const primaryMenuItems = [
    {
      href: 'https://blog.prizefordice.com',
      external: true,
      icon: Newspaper,
      tint: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
      title: 'BLOG',
      subtitle: isEn
        ? 'Articles & news · blog.prizefordice.com'
        : 'บทความและข่าวสาร · blog.prizefordice.com',
    },
    {
      href: '/roadmap',
      icon: Map,
      tint: 'bg-indigo-50 dark:bg-indigo-950/55 text-indigo-600 dark:text-indigo-300',
      title: isEn ? 'DICE Roadmap' : 'เส้นทางของ DICE',
      subtitle: isEn ? '2026–2027 journey & milestones' : 'แผนกิจกรรมปี 2026–2027',
    },
    {
      href: '/prize-guide',
      icon: BookOpen,
      tint: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
      title: isEn ? 'PRIZE Guide' : 'คู่มือไพรซ์',
      subtitle: isEn ? 'Starter guide for new fans' : 'คู่มือรู้จักและติดตาม DICE',
    },
    {
      href: '/fanbase',
      icon: Users,
      tint: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300',
      title: isEn ? 'Fanbases' : 'ฐานแฟนคลับ',
      subtitle: isEn ? 'Community & fanbase directory' : 'รวมบ้านแฟนเบสของวง',
    },
    {
      href: '/fanchant',
      icon: Megaphone,
      tint: 'bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-300',
      title: isEn ? 'Fanchant' : 'แฟนแชนท์',
      subtitle: isEn ? 'Cheer guides for live shows' : 'รวมบทเชียร์หน้าเวที',
    },
    {
      href: '/extension',
      icon: Puzzle,
      tint: 'bg-[#F3EFFF] dark:bg-[#261E42] text-[#6D4AFF] dark:text-[#C0B0FF]',
      title: isEn ? 'Extensions & Charts' : 'ส่วนเสริม & ชาร์ต',
      subtitle: isEn ? 'DICE Chart & MV view counter' : 'ชาร์ตเพลงและยอดวิว MV',
    },
    {
      href: '/search',
      icon: Search,
      tint: 'bg-[#F1EFF8] dark:bg-[#242034] text-[#49435E] dark:text-[#CFC9E2]',
      title: isEn ? 'Search Everything' : 'ค้นหาทั้งหมด',
      subtitle: isEn ? 'Schedules, works & info' : 'ค้นหาตารางงาน ผลงาน และข้อมูล',
    },
  ];

  const supportMenuItems = [
    { href: '/about', icon: Info, label: isEn ? 'About' : 'เกี่ยวกับเว็บ' },
    { href: '/contact', icon: Mail, label: isEn ? 'Contact' : 'ติดต่อเรา' },
    { href: '/terms', icon: FileText, label: isEn ? 'Terms' : 'ข้อกำหนดการใช้งาน' },
    { href: '/privacy', icon: Shield, label: isEn ? 'Privacy Policy' : 'นโยบายความเป็นส่วนตัว' },
  ];

  return (
    <div className="lg:hidden">
      {/* Brief Cold-Launch Native Splash Screen */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="pfd-native-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03, pointerEvents: 'none' }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[linear-gradient(155deg,#F3EEFF_0%,#FAF8FF_45%,#EEF5FF_100%)] dark:bg-[linear-gradient(155deg,#0B0914_0%,#141026_55%,#0C1020_100%)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-4"
            >
              <div className="w-20 h-20 rounded-[22px] bg-white dark:bg-[#191529] shadow-[0_22px_48px_-16px_rgba(109,74,255,0.45)] border border-white/80 dark:border-white/15 overflow-hidden flex items-center justify-center p-2">
                <img
                  src="/pwa-192x192.png"
                  alt="PRIZE FOR DICE"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-sm font-bold tracking-[0.14em] text-[#22212A] dark:text-[#F4F3F8]">
                PRIZE FOR DICE
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pull-to-Refresh Floating Indicator */}
      {(pullDistance > 6 || isRefreshing) && (
        <div
          aria-live="polite"
          style={{
            transform: `translate(-50%, ${isRefreshing ? 14 : Math.max(-24, pullDistance - 24)}px)`,
            opacity: isRefreshing ? 1 : Math.min(1, pullDistance / 46),
          }}
          className="fixed left-1/2 top-[calc(52px+env(safe-area-inset-top))] z-[45] pointer-events-none transition-[transform,opacity] duration-150"
        >
          <div className="w-9 h-9 rounded-full bg-white/95 dark:bg-[#1C172E]/95 border border-[#E5DFFA] dark:border-white/15 shadow-[0_10px_24px_-8px_rgba(73,48,168,0.35)] flex items-center justify-center text-[#6D4AFF] dark:text-[#C5B6FF]">
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
              style={
                !isRefreshing ? { transform: `rotate(${pullDistance * 3.4}deg)` } : undefined
              }
            />
          </div>
        </div>
      )}

      {/* Left-Edge Swipe-Back Indicator */}
      {edgeSwipeProgress > 0.08 && (
        <div
          aria-hidden="true"
          style={{
            transform: `translate(${-16 + edgeSwipeProgress * 30}px, -50%) scale(${0.8 + edgeSwipeProgress * 0.25})`,
            opacity: Math.min(1, edgeSwipeProgress * 1.15),
          }}
          className="fixed left-0 top-1/2 z-[45] pointer-events-none w-9 h-9 rounded-full bg-[#6D4AFF] text-white shadow-[0_10px_24px_-8px_rgba(109,74,255,0.6)] flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2.4} />
        </div>
      )}

      {/* Brief Native Status Toast */}
      <AnimatePresence>
        {refreshToast && (
          <motion.div
            key="pfd-native-toast"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed left-1/2 -translate-x-1/2 top-[calc(60px+env(safe-area-inset-top))] z-[46] pointer-events-none px-4 py-1.5 rounded-full bg-[#1E1A2E]/92 dark:bg-[#EFEAFF]/95 text-white dark:text-[#1D1830] text-[11.5px] font-semibold shadow-[0_12px_28px_-10px_rgba(20,16,38,0.45)] whitespace-nowrap"
          >
            {refreshToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edge-to-Edge Native Top App Bar (52px + safe-area-inset-top) */}
      <header
        aria-label={isEn ? 'App header' : 'แถบหัวแอป'}
        className={`fixed top-0 inset-x-0 z-40 pt-[env(safe-area-inset-top)] bg-white/90 dark:bg-[#0F0C18]/90 backdrop-blur-2xl backdrop-saturate-150 transition-[border-color,box-shadow] duration-200 border-b ${
          isScrolled
            ? 'border-black/[0.08] dark:border-white/[0.1] shadow-[0_6px_20px_-14px_rgba(20,16,38,0.28)] dark:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.72)]'
            : 'border-black/[0.05] dark:border-white/[0.06]'
        }`}
      >
        <div className="relative h-[52px] px-2 flex items-center justify-between gap-2">
          {/* Left Slot: Brand Logo (Home) or Back Chevron (Sub-page) */}
          <div className="flex items-center shrink-0 z-10">
            {isHome ? (
              <button
                type="button"
                onClick={() => handleTabPress('/')}
                aria-label="PRIZE FOR DICE"
                className="pfd-native-tap flex items-center min-h-[44px] px-2 rounded-xl cursor-pointer"
              >
                <img
                  src={resolveTrimmedLogoUrl(rawLogoSrc, 600)}
                  alt="PRIZE FOR DICE"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const direct = resolveAppAssetUrl(rawLogoSrc);
                    if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                      el.dataset.fb = '1';
                      el.src = direct;
                    }
                  }}
                  className={`h-[25px] w-auto max-w-[144px] object-contain ${getAdaptiveLogoClass(rawLogoSrc)}`}
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBack}
                aria-label={isEn ? 'Go back' : 'ย้อนกลับ'}
                className="pfd-native-tap inline-flex items-center justify-center w-[44px] h-[44px] rounded-xl text-[#1D1B26] dark:text-[#F4F3F8] active:bg-black/[0.06] dark:active:bg-white/[0.1] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-[23px] h-[23px]" strokeWidth={2.2} />
              </button>
            )}
          </div>

          {/* Centered Native Page Title on Sub-Pages */}
          {!isHome && (
            <h1 className="pointer-events-none absolute inset-x-[92px] text-center text-[15.5px] font-bold tracking-tight text-[#1D1B26] dark:text-[#F5F4FA] truncate">
              {pageTitle}
            </h1>
          )}

          {/* Right Slot: Compact Native Action Icons */}
          <div className="flex items-center gap-0.5 shrink-0 z-10 text-[#1F1D29] dark:text-[#F4F3F8]">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onOpenSearch();
              }}
              aria-label={isEn ? 'Search' : 'ค้นหา'}
              className="pfd-native-tap inline-flex items-center justify-center w-[42px] h-[42px] rounded-xl active:bg-black/[0.06] dark:active:bg-white/[0.1] cursor-pointer"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={2} />
            </button>

            {isNotifBellEnabled && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(5);
                  setIsMoreOpen(false);
                  setIsNotifOpen(true);
                  void cmsStore.hydrateFromServer({ force: true });
                }}
                aria-label={
                  isEn
                    ? `Notifications (${unreadCount} unread)`
                    : `การแจ้งเตือน (${unreadCount} รายการใหม่)`
                }
                className="pfd-native-tap relative inline-flex items-center justify-center w-[42px] h-[42px] rounded-xl active:bg-black/[0.06] dark:active:bg-white/[0.1] cursor-pointer"
              >
                <Bell className="w-[19px] h-[19px]" strokeWidth={2} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#6D4AFF] text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Quiet Offline Status Strip */}
        <AnimatePresence>
          {!isOnline && (
            <motion.div
              key="pfd-offline-strip"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-amber-200/70 dark:border-amber-500/20 bg-amber-50/95 dark:bg-amber-950/85"
            >
              <div className="px-4 py-1.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {isEn
                    ? 'Offline mode · Showing saved data'
                    : 'ไม่มีอินเทอร์เน็ต · แสดงข้อมูลล่าสุดที่บันทึกไว้'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Edge-to-Edge Native Fixed Bottom Tab Bar (60px + safe-area-inset-bottom) */}
      <nav
        aria-label={isEn ? 'Bottom navigation' : 'แถบนำทางด้านล่าง'}
        className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] bg-white/90 dark:bg-[#0F0C18]/90 backdrop-blur-2xl backdrop-saturate-150 border-t border-black/[0.07] dark:border-white/[0.08] shadow-[0_-4px_24px_-14px_rgba(20,16,38,0.22)] dark:shadow-[0_-6px_28px_-14px_rgba(0,0,0,0.72)]"
      >
        <div className="grid grid-cols-5 h-[60px] items-center px-1">
          {[
            {
              id: 'home',
              label: isEn ? 'Home' : 'หน้าแรก',
              icon: Home,
              onPress: () => handleTabPress('/'),
            },
            {
              id: 'schedule',
              label: isEn ? 'Schedule' : 'ตารางงาน',
              icon: Calendar,
              onPress: () => handleTabPress('/schedule'),
            },
            {
              id: 'works',
              label: isEn ? 'Works' : 'ผลงาน',
              icon: Disc3,
              onPress: () => handleTabPress('/works'),
            },
            {
              id: 'dice',
              label: 'DICE',
              icon: Users,
              onPress: () => handleTabPress('/dice'),
            },
            {
              id: 'more',
              label: isEn ? 'More' : 'เพิ่มเติม',
              icon: LayoutGrid,
              onPress: () => {
                triggerHaptic(6);
                setIsNotifOpen(false);
                setIsMoreOpen((prev) => !prev);
              },
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTabId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onPress}
                aria-current={isActive ? 'page' : undefined}
                className="pfd-native-tap relative flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 cursor-pointer"
              >
                {isActive && (
                  <motion.span
                    layoutId="pfd-native-tab-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute top-1.5 w-11 h-7 rounded-full bg-[#EFEAFF] dark:bg-[#2A204C]"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  animate={{ scale: isActive ? 1.07 : 1, y: isActive ? -0.5 : 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                  className="relative z-10 inline-flex items-center justify-center"
                >
                  <Icon
                    className={`w-[20px] h-[20px] transition-colors ${
                      isActive
                        ? 'text-[#6D4AFF] dark:text-[#C4B5FF]'
                        : 'text-[#6D697E] dark:text-[#9A95AD]'
                    }`}
                    strokeWidth={isActive ? 2.4 : 1.9}
                  />
                </motion.span>
                <span
                  className={`relative z-10 text-[10px] leading-tight tracking-tight truncate max-w-full px-0.5 transition-colors ${
                    isActive
                      ? 'font-bold text-[#4930A8] dark:text-[#E2D9FF]'
                      : 'font-medium text-[#6D697E] dark:text-[#9A95AD]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Native "More" Bottom Sheet */}
      <AnimatePresence>
        {isMoreOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              key="native-more-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsMoreOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              key="native-more-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={isEn ? 'App menu' : 'เมนูเพิ่มเติม'}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              drag="y"
              dragControls={moreDragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleSheetDragEnd(() => setIsMoreOpen(false))}
              className="relative z-10 max-h-[86dvh] flex flex-col rounded-t-[28px] bg-[#F6F5FA] dark:bg-[#120F1C] border-t border-black/[0.06] dark:border-white/10 shadow-[0_-16px_48px_-12px_rgba(17,15,25,0.4)] pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
              {/* Grab Handle + Header (Swipe-to-Dismiss Zone) */}
              <div
                onPointerDown={(e) => moreDragControls.start(e)}
                className="touch-none select-none shrink-0"
              >
                <div className="pt-2.5 pb-1.5 flex justify-center">
                  <span className="w-10 h-1 rounded-full bg-[#D0C9E2] dark:bg-[#3A3354]" />
                </div>

                <div className="px-5 pb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1D1830] border border-[#E5DFFA] dark:border-[#2F274A] overflow-hidden shrink-0 flex items-center justify-center p-1">
                      <img
                        src="/pwa-192x192.png"
                        alt="PRIZE FOR DICE"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#1D1B26] dark:text-[#F5F4FA] truncate">
                        PRIZE FOR DICE
                      </p>
                      <p className="text-[11px] text-[#66627A] dark:text-[#A6A0BC] truncate">
                        {isEn ? 'Mobile App Menu' : 'เมนูแอปทั้งหมด'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMoreOpen(false)}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-label={isEn ? 'Close menu' : 'ปิดเมนู'}
                    className="pfd-native-tap w-9 h-9 rounded-full bg-[#EAE5FA] dark:bg-[#241D3E] text-[#4930A8] dark:text-[#D5C9FF] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Sheet Body */}
              <div className="pfd-native-scroll flex-1 overflow-y-auto overscroll-contain px-4 pb-3 space-y-4">
                {/* Quick Settings Row: Theme + Language */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      onToggleTheme();
                    }}
                    className="pfd-native-tap min-h-[48px] px-3.5 rounded-2xl bg-white dark:bg-[#1B1729] border border-[#EAE6F5] dark:border-[#2A2440] flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#F2EEFF] dark:bg-[#282047] flex items-center justify-center shrink-0">
                      {isDark ? (
                        <Sun className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Moon className="w-4 h-4 text-[#6D4AFF]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#6B677E] dark:text-[#A29CB8]">
                        {isEn ? 'Appearance' : 'ธีมหน้าจอ'}
                      </p>
                      <p className="text-xs font-bold text-[#1F1D29] dark:text-[#F4F3F8] truncate">
                        {isDark
                          ? isEn
                            ? 'Dark Mode'
                            : 'โหมดมืด'
                          : isEn
                            ? 'Light Mode'
                            : 'โหมดสว่าง'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      void loadEnTranslationsModule();
                      void import('./AutoTranslateEngine').catch(() => null);
                      void cmsStore.hydrateTranslations();
                      setIsLangExpanded((prev) => !prev);
                    }}
                    aria-expanded={isLangExpanded}
                    className={`pfd-native-tap min-h-[48px] px-3.5 rounded-2xl border flex items-center gap-2.5 text-left cursor-pointer transition-colors ${
                      isLangExpanded
                        ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                        : 'bg-white dark:bg-[#1B1729] border-[#EAE6F5] dark:border-[#2A2440] text-[#1F1D29] dark:text-[#F4F3F8]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isLangExpanded
                          ? 'bg-white/20 text-white'
                          : 'bg-[#F2EEFF] dark:bg-[#282047] text-[#6D4AFF] dark:text-[#B9A7FF]'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[10px] ${
                          isLangExpanded
                            ? 'text-white/80'
                            : 'text-[#6B677E] dark:text-[#A29CB8]'
                        }`}
                      >
                        {isEn ? 'Language' : 'ภาษา'}
                      </p>
                      <p className="text-xs font-bold truncate">
                        {LANGUAGE_OPTIONS.find((opt) => opt.code === lang)?.nativeLabel ||
                          lang.toUpperCase()}
                      </p>
                    </div>
                  </button>
                </div>

                {isLangExpanded && (
                  <div className="grid grid-cols-2 gap-1.5 p-2 rounded-2xl bg-white dark:bg-[#1B1729] border border-[#EAE6F5] dark:border-[#2A2440]">
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onFocus={() => preloadLanguage(opt.code)}
                        onClick={() => {
                          triggerHaptic(5);
                          setLang(opt.code);
                          setIsLangExpanded(false);
                          setIsMoreOpen(false);
                        }}
                        className={`pfd-native-tap min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-1 cursor-pointer ${
                          lang === opt.code
                            ? 'bg-[#6D4AFF] text-white'
                            : 'bg-[#F5F3FC] dark:bg-[#241E3A] text-[#22212A] dark:text-[#F4F3F8]'
                        }`}
                      >
                        <span className="truncate">{opt.nativeLabel}</span>
                        {lang === opt.code ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <span className="text-[10px] opacity-70">{opt.shortLabel}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Primary Feature Rows (iOS Inset Grouped List style) */}
                <div className="space-y-1.5">
                  <p className="px-1.5 text-[11px] font-semibold text-[#7A758D] dark:text-[#9B95B0]">
                    {isEn ? 'Explore' : 'สำรวจเพิ่มเติม'}
                  </p>
                  <div className="rounded-2xl bg-white dark:bg-[#1B1729] border border-[#EAE6F5] dark:border-[#2A2440] divide-y divide-[#F0ECF8] dark:divide-[#26213A] overflow-hidden">
                    {primaryMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => handleSheetNavigate(item.href)}
                          className="pfd-native-tap w-full min-h-[56px] px-4 py-2.5 flex items-center gap-3 text-left active:bg-[#F5F2FF] dark:active:bg-[#251E3E] cursor-pointer"
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tint}`}
                          >
                            <Icon className="w-[18px] h-[18px]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-semibold text-[#1F1D29] dark:text-[#F4F3F8] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#6D697E] dark:text-[#A19BB8] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                          {item.external ? (
                            <ArrowUpRight className="w-4 h-4 text-[#A9A3BD] dark:text-[#665F7E] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[#A9A3BD] dark:text-[#665F7E] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Essential Info & Legal Links + Share App */}
                <div className="space-y-1.5">
                  <p className="px-1.5 text-[11px] font-semibold text-[#7A758D] dark:text-[#9B95B0]">
                    {isEn ? 'App & Information' : 'ข้อมูลและการแชร์'}
                  </p>
                  <div className="rounded-2xl bg-white dark:bg-[#1B1729] border border-[#EAE6F5] dark:border-[#2A2440] divide-y divide-[#F0ECF8] dark:divide-[#26213A] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => void handleShareApp()}
                      className="pfd-native-tap w-full min-h-[48px] px-4 py-2 flex items-center gap-3 text-left active:bg-[#F5F2FF] dark:active:bg-[#251E3E] cursor-pointer"
                    >
                      {isSharedLink ? (
                        <Check className="w-[17px] h-[17px] text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Share2 className="w-[17px] h-[17px] text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
                      )}
                      <span className="text-[13px] font-medium text-[#22212A] dark:text-[#EFEBF8] flex-1 truncate">
                        {isSharedLink
                          ? isEn
                            ? 'App link copied'
                            : 'คัดลอกลิงก์แอปแล้ว'
                          : isEn
                            ? 'Share App'
                            : 'แชร์แอปให้เพื่อน'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#A9A3BD] dark:text-[#665F7E] shrink-0" />
                    </button>
                    {supportMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => handleSheetNavigate(item.href)}
                          className="pfd-native-tap w-full min-h-[48px] px-4 py-2 flex items-center gap-3 text-left active:bg-[#F5F2FF] dark:active:bg-[#251E3E] cursor-pointer"
                        >
                          <Icon className="w-[17px] h-[17px] text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
                          <span className="text-[13px] font-medium text-[#22212A] dark:text-[#EFEBF8] flex-1 truncate">
                            {item.label}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#A9A3BD] dark:text-[#665F7E] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Social Links & Quiet Copyright */}
                <div className="pt-1 pb-2 text-center space-y-2.5">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {settings.socialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pfd-native-tap inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#1B1729] border border-[#EAE6F5] dark:border-[#2A2440] text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF]"
                      >
                        <span>{social.label}</span>
                        <ArrowUpRight className="w-3 h-3 opacity-70" />
                      </a>
                    ))}
                  </div>
                  <p className="text-[10.5px] text-[#7D7890] dark:text-[#908AA6]">
                    {LOCKED_COPYRIGHT}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Native Notifications Bottom Sheet */}
      <AnimatePresence>
        {isNotifBellEnabled && isNotifOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              key="native-notif-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsNotifOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              key="native-notif-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={notifHeaderTitle}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              drag="y"
              dragControls={notifDragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleSheetDragEnd(() => setIsNotifOpen(false))}
              className="relative z-10 max-h-[82dvh] flex flex-col rounded-t-[28px] bg-white dark:bg-[#14111E] border-t border-black/[0.06] dark:border-white/10 shadow-[0_-16px_48px_-12px_rgba(17,15,25,0.4)] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              {/* Grab Handle + Header (Swipe-to-Dismiss Zone) */}
              <div
                onPointerDown={(e) => notifDragControls.start(e)}
                className="touch-none select-none shrink-0"
              >
                <div className="pt-2.5 pb-1 flex justify-center">
                  <span className="w-10 h-1 rounded-full bg-[#D0C9E2] dark:bg-[#3A3354]" />
                </div>

                <div className="px-4 pb-3 pt-1 border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[#1D1B26] dark:text-[#F4F3F8] truncate">
                      {notifHeaderTitle}
                    </p>
                    <p className="text-[11px] text-[#66627A] dark:text-[#A6A0BC] tabular-nums">
                      {unreadCount > 0
                        ? isEn
                          ? `${unreadCount} unread updates`
                          : `${unreadCount} รายการที่ยังไม่ได้อ่าน`
                        : isEn
                          ? 'You are all caught up'
                          : 'อ่านครบทุกรายการแล้ว'}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void triggerManualRefresh(false)}
                      disabled={isRefreshing}
                      aria-label={isEn ? 'Refresh notifications' : 'รีเฟรชการแจ้งเตือน'}
                      className="pfd-native-tap w-9 h-9 rounded-full bg-[#F3F1FA] dark:bg-[#241E3A] text-[#5B576C] dark:text-[#C5BFD9] flex items-center justify-center cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#6D4AFF] dark:text-[#C5B6FF]' : ''}`} />
                    </button>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(5);
                          markAllNotifsRead();
                        }}
                        className="pfd-native-tap inline-flex items-center gap-1 px-3 h-9 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF] cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Mark all' : 'อ่านทั้งหมด'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsNotifOpen(false)}
                      aria-label={isEn ? 'Close notifications' : 'ปิดการแจ้งเตือน'}
                      className="pfd-native-tap w-9 h-9 rounded-full bg-[#F3F1FA] dark:bg-[#241E3A] text-[#5B576C] dark:text-[#C5BFD9] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="pfd-native-scroll flex-1 overflow-y-auto overscroll-contain divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                {notifications.length === 0 ? (
                  <div className="py-12 px-6 text-center text-xs text-[#6B677E] dark:text-[#A29CB8]">
                    {isEn ? 'No new updates right now.' : 'ยังไม่มีรายการอัปเดตใหม่ในขณะนี้'}
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !readSet.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          markNotifRead(item.id);
                          handleSheetNavigate(item.href, item.targetId);
                        }}
                        className={`pfd-native-tap w-full px-4 py-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                          isUnread
                            ? 'bg-[#EFEAFF]/70 dark:bg-[#241D42]/65'
                            : 'bg-transparent active:bg-[#F5F3FC] dark:active:bg-[#1E1A2D]'
                        }`}
                      >
                        {item.image && (
                          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F2EEFC] dark:bg-[#241E3A] border border-black/[0.06] dark:border-white/10 shrink-0 mt-0.5">
                            <img
                              src={resolveOptimizedImageUrl(item.image, 160)}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                const img = e.currentTarget;
                                const direct = resolveAppAssetUrl(item.image);
                                if (img.dataset.fb !== '1' && direct && img.src !== direct) {
                                  img.dataset.fb = '1';
                                  img.src = direct;
                                } else {
                                  img.style.display = 'none';
                                }
                              }}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-snug">
                            <span className="font-semibold text-[#6D4AFF] dark:text-[#C1B1FF]">
                              {item.badge}
                            </span>
                            {item.meta && (
                              <>
                                <span aria-hidden="true" className="text-[#BDB7D0] dark:text-[#5B5475]">
                                  ·
                                </span>
                                <span className="text-[#6D697E] dark:text-[#A19BB8] tabular-nums">
                                  {item.meta}
                                </span>
                              </>
                            )}
                            {item.isPinned && (
                              <>
                                <span aria-hidden="true" className="text-[#BDB7D0] dark:text-[#5B5475]">
                                  ·
                                </span>
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                  {isEn ? 'Pinned' : 'ปักหมุด'}
                                </span>
                              </>
                            )}
                          </div>
                          <p
                            className={`text-[13px] leading-snug line-clamp-2 ${
                              isUnread
                                ? 'font-semibold text-[#1F1D29] dark:text-[#F4F3F8]'
                                : 'font-medium text-[#4A4659] dark:text-[#CFCBE0]'
                            }`}
                          >
                            {item.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 pt-1 shrink-0">
                          {isUnread && (
                            <span
                              aria-label={isEn ? 'Unread' : 'ยังไม่ได้อ่าน'}
                              className="w-2 h-2 rounded-full bg-[#6D4AFF] shrink-0"
                            />
                          )}
                          <ChevronRight className="w-4 h-4 text-[#B1AAC6] dark:text-[#5F5878] shrink-0" />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
