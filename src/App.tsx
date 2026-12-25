/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Component,
  ComponentType,
  ErrorInfo,
  lazy,
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackgroundMusicPlayer } from './components/BackgroundMusicPlayer';
import { DiceBackgroundDecor } from './components/DiceBackgroundDecor';
import type { DiceSubPage } from './components/DicePages';
import { FloatingHeader } from './components/FloatingHeader';
import { HeroBanner } from './components/HeroBanner';
import { WinterGreetingStrip } from './components/WinterIllustrations';
import { LanguageLoadingOverlay } from './components/LanguageLoadingOverlay';
import { NativeMobileAppShell } from './components/NativeMobileAppShell';
import { NativeMobileHome } from './components/NativeMobileHome';

function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|chunkloaderror|outdated optimize dep/i.test(
    msg
  );
}

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (!isChunkLoadError(err) || attempt === 2) {
          break;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 250 * (attempt + 1)));
      }
    }
    if (typeof window !== 'undefined' && isChunkLoadError(lastError)) {
      try {
        const key = 'pfd_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    throw lastError;
  });
}

const AdminMaintenancePreviewBar = lazyWithRetry(() =>
  import('./components/MaintenanceScreen').then((m) => ({
    default: m.AdminMaintenancePreviewBar,
  }))
);
const MaintenanceScreen = lazyWithRetry(() =>
  import('./components/MaintenanceScreen').then((m) => ({
    default: m.MaintenanceScreen,
  }))
);
import { OfflineIndicator, PWAInstallGuideModal } from './components/PWAInstallControls';
import { TodayUpdateSection } from './components/TodayUpdateSection';
import { ProtectedAdminRoute } from './components/admin/ProtectedAdminRoute';
import { isGalleryRoutePath, isLittleGalaxyRoutePath } from './config/features';
import { useAdminAuth } from './context/AdminAuthContext';
import { PWAInstallProvider, usePWAContext } from './context/PWAInstallContext';

const FeatureMaintenancePage = lazyWithRetry(() =>
  import('./components/FeatureMaintenancePage').then((m) => ({
    default: m.FeatureMaintenancePage,
  }))
);
const DiceTubeApp = lazyWithRetry(() => import('./dicetube/DiceTubeApp'));
const BlogTestApp = lazyWithRetry(() => import('./blogtest/BlogTestApp'));

function isDiceTubeRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0];
  return clean === '/dicetube' || clean.startsWith('/dicetube/');
}

function isBlogRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0];
  return (
    clean === '/blog' ||
    clean.startsWith('/blog/') ||
    clean === '/blog-test' ||
    clean.startsWith('/blog-test/')
  );
}

function isLegacyBlogTestPath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0];
  return clean === '/blog-test' || clean.startsWith('/blog-test/');
}
import {
  buildScheduleItemSeoMeta,
  getRouteSeoMeta,
} from './utils/seoMeta';

const ArtistInfoSection = lazyWithRetry(() =>
  import('./components/ArtistInfoSection').then((m) => ({ default: m.ArtistInfoSection }))
);
const AutoTranslateEngine = lazyWithRetry(() =>
  import('./components/AutoTranslateEngine').then((m) => ({ default: m.AutoTranslateEngine }))
);
const CookieConsentBanner = lazyWithRetry(() =>
  import('./components/CookieConsentBanner').then((m) => ({ default: m.CookieConsentBanner }))
);
const DiceRollGimmick = lazyWithRetry(() =>
  import('./components/DiceRollGimmick').then((m) => ({ default: m.DiceRollGimmick }))
);
const Footer = lazyWithRetry(() =>
  import('./components/Footer').then((m) => ({ default: m.Footer }))
);
const ScheduleSection = lazyWithRetry(() =>
  import('./components/ScheduleSection').then((m) => ({ default: m.ScheduleSection }))
);
const WorksSection = lazyWithRetry(() =>
  import('./components/WorksSection').then((m) => ({ default: m.WorksSection }))
);
const DiceMerchSection = lazyWithRetry(() =>
  import('./components/DiceMerchSection').then((m) => ({ default: m.DiceMerchSection }))
);

const AboutWebsitePage = lazyWithRetry(() =>
  import('./components/AboutWebsitePage').then((m) => ({ default: m.AboutWebsitePage }))
);
const ContactPage = lazyWithRetry(() =>
  import('./components/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const DicePages = lazyWithRetry(() =>
  import('./components/DicePages').then((m) => ({ default: m.DicePages }))
);
const FanbasePage = lazyWithRetry(() =>
  import('./components/FanbasePage').then((m) => ({ default: m.FanbasePage }))
);
const FanchantPage = lazyWithRetry(() =>
  import('./components/FanchantPage').then((m) => ({ default: m.FanchantPage }))
);
const AppsPage = lazyWithRetry(() =>
  import('./components/AppsPage').then((m) => ({ default: m.AppsPage }))
);
const HelpPage = lazyWithRetry(() =>
  import('./components/HelpPage').then((m) => ({ default: m.HelpPage }))
);
const LegalDocumentPage = lazyWithRetry(() =>
  import('./components/LegalDocumentPage').then((m) => ({ default: m.LegalDocumentPage }))
);
const MemberDashboardPage = lazyWithRetry(() =>
  import('./components/MemberDashboardPage').then((m) => ({ default: m.MemberDashboardPage }))
);
const MemberLoginPage = lazyWithRetry(() =>
  import('./components/MemberLoginPage').then((m) => ({ default: m.MemberLoginPage }))
);
const MemberPortalModal = lazyWithRetry(() =>
  import('./components/MemberPortalModal').then((m) => ({ default: m.MemberPortalModal }))
);
const PrizeGuidePage = lazyWithRetry(() =>
  import('./components/PrizeGuidePage').then((m) => ({ default: m.PrizeGuidePage }))
);
const RoadmapPage = lazyWithRetry(() =>
  import('./components/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const SearchModal = lazyWithRetry(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const SearchPage = lazyWithRetry(() =>
  import('./components/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const SystemStatusPage = lazyWithRetry(() =>
  import('./components/SystemStatusPage').then((m) => ({ default: m.SystemStatusPage }))
);
const AdminDashboardPage = lazyWithRetry(() =>
  import('./components/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminLoginPage = lazyWithRetry(() =>
  import('./components/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const DiceChartPage = lazyWithRetry(() =>
  import('./components/extensions/DiceChartPage').then((m) => ({ default: m.DiceChartPage }))
);
const DiceMvViewCounterPage = lazyWithRetry(() =>
  import('./components/extensions/DiceMvViewCounterPage').then((m) => ({
    default: m.DiceMvViewCounterPage,
  }))
);
const ExtensionHubPage = lazyWithRetry(() =>
  import('./components/extensions/ExtensionHubPage').then((m) => ({
    default: m.ExtensionHubPage,
  }))
);
const LiveSiteEditor = lazyWithRetry(() =>
  import('./components/admin/LiveSiteEditor').then((m) => ({
    default: m.LiveSiteEditor,
  }))
);
const InlineAdminAuthModal = lazyWithRetry(() =>
  import('./components/admin/InlineAdminAuthModal').then((m) => ({
    default: m.InlineAdminAuthModal,
  }))
);
import { AdminAuthProvider } from './context/AdminAuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { MemberAuthProvider } from './context/MemberAuthContext';
import { OFFICIAL_DICE_SOCIAL_LINKS } from './data/artists';
import { cmsStore } from './services/cmsStore';
import {
  contentRepository,
  getLoadedEnTranslations,
  loadEnTranslationsModule,
} from './services/contentRepository';
import { ScheduleEvent, WorkItem, WorkSectionSlug } from './types/cms';

const WORK_SECTION_SLUGS: WorkSectionSlug[] = ['music', 'albums'];
const BLOG_INTERNAL_PATH = '/blog';
const FANSUB_EXTERNAL_URL = 'https://fansub.prizefordice.com';

function isBlogExternalPath(pathname: string): boolean {
  return pathname === '/news' || pathname.startsWith('/news/');
}

function isBlogTargetUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (/^https?:\/\/blog\.prizefordice\.com(?:[/?#]|$)/i.test(trimmed)) {
    return true;
  }
  const pathOnly = trimmed.split('?')[0].split('#')[0];
  const norm = normalizePath(pathOnly);
  return norm === '/blog' || norm.startsWith('/blog/') || norm === '/blog-test' || norm.startsWith('/blog-test/') || isBlogExternalPath(norm);
}

function isFansubExternalPath(pathname: string): boolean {
  return (
    pathname === '/fansub' ||
    pathname.startsWith('/fansub/') ||
    pathname === '/extension/fansub' ||
    pathname.startsWith('/extension/fansub/')
  );
}

function getAppBasePrefix(): string {
  const rawBase = import.meta.env.BASE_URL || '/';
  if (/^https?:\/\//i.test(rawBase)) {
    try {
      const p = new URL(rawBase).pathname.replace(/\/+$/, '');
      return p === '/' ? '' : p;
    } catch {
      return '';
    }
  }
  return rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
}

function normalizePath(pathname: string): string {
  let clean = pathname || '/';
  const basePrefix = getAppBasePrefix();
  if (basePrefix && (clean === basePrefix || clean.startsWith(`${basePrefix}/`))) {
    clean = clean.slice(basePrefix.length) || '/';
  }
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean || '/';
}

function toBrowserHistoryPath(appPath: string): string {
  const basePrefix = getAppBasePrefix();
  if (!basePrefix) return appPath;
  return appPath === '/' ? `${basePrefix}/` : `${basePrefix}${appPath}`;
}

let clientErrorCountThisSession = 0;

function reportClientError(message: string, stack?: string, source = 'runtime') {
  try {
    if (typeof window === 'undefined' || !message) return;
    if (clientErrorCountThisSession >= 5) return;
    clientErrorCountThisSession += 1;
    void fetch('/backend/client-errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        message: message.slice(0, 400),
        stack: stack ? stack.slice(0, 1200) : undefined,
        path: window.location.pathname || '/',
        source,
      }),
    }).catch(() => {});
  } catch {
    // Non-blocking error telemetry
  }
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PRIZE FOR DICE runtime boundary caught:', error, info);
    const msg = error?.message || '';
    if (
      typeof window !== 'undefined' &&
      /reading 'use(?:State|Effect|Context|Ref|Memo|Callback|Reducer)'|invalid hook call|outdated optimize dep/i.test(
        msg
      )
    ) {
      try {
        const key = 'pfd_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
          return;
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    reportClientError(
      msg || 'AppErrorBoundary caught runtime error',
      error?.stack || info?.componentStack || undefined,
      'app-boundary'
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#FBF7F0] via-[#F7F0E4] to-[#EFE6D8] dark:from-[#0C1411] dark:via-[#111D18] dark:to-[#0A1310] text-[#241C18] dark:text-[#F7F1E7] px-4">
          <div className="max-w-md w-full rounded-3xl pfd-glass-surface p-7 text-center space-y-4">
            <h1 className="text-xl font-bold">เกิดข้อผิดพลาดชั่วคราว</h1>
            <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2]">
              ระบบตรวจพบปัญหาการแสดงผลชั่วคราว กรุณากดโหลดหน้าใหม่หรือกลับไปหน้าหลัก
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-full bg-[#A52B35] hover:bg-[#8A222B] text-white text-xs font-semibold cursor-pointer"
              >
                โหลดหน้าใหม่
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  window.location.assign(toBrowserHistoryPath('/'));
                }}
                className="px-5 py-2.5 rounded-full bg-[#F5EAE4] dark:bg-[#1D2F27] text-[#1F4234] dark:text-[#DEC084] text-xs font-semibold cursor-pointer"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

class RouteErrorBoundary extends Component<
  { resetKey: string; onResetHome: () => void; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { resetKey: string; onResetHome: () => void; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Route boundary caught error:', error, info);
    const msg = error?.message || '';
    if (
      typeof window !== 'undefined' &&
      /reading 'use(?:State|Effect|Context|Ref|Memo|Callback|Reducer)'|invalid hook call|outdated optimize dep/i.test(
        msg
      )
    ) {
      try {
        const key = 'pfd_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
          return;
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    reportClientError(
      msg || 'RouteErrorBoundary caught error',
      error?.stack || info?.componentStack || undefined,
      'route-boundary'
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="pt-32 pb-24 px-4 sm:px-6 max-w-xl mx-auto text-center space-y-4">
          <h2 className="text-xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
            ไม่สามารถโหลดหน้านี้ได้ชั่วคราว
          </h2>
          <p className="text-xs sm:text-sm text-[#6C5E53] dark:text-[#AFA392]">
            กรุณากดลองใหม่อีกครั้งหรือกลับไปยังหน้าหลัก
          </p>
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-5 py-2.5 rounded-full bg-[#A52B35] hover:bg-[#8A222B] text-white text-xs font-semibold cursor-pointer"
            >
              ลองใหม่
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onResetHome();
              }}
              className="px-5 py-2.5 rounded-full bg-[#F5EAE4] dark:bg-[#1D2F27] text-[#1F4234] dark:text-[#DEC084] text-xs font-semibold cursor-pointer"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const { lang } = useLanguage();
  const { isStandalone } = usePWAContext();
  const { status: adminStatus, adminUser } = useAdminAuth();
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [isDark, setIsDark] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isInlineAdminAuthOpen, setIsInlineAdminAuthOpen] = useState(false);
  const [cmsVersion, setCmsVersion] = useState(0);
  const hasNavigatedRef = useRef(false);
  const [adminPreviewPref, setAdminPreviewPref] = useState<'preview' | 'maintenance' | null>(() => {
    try {
      const stored = window.sessionStorage.getItem('pfd_admin_preview_pref');
      return stored === 'preview' || stored === 'maintenance' ? stored : null;
    } catch {
      return null;
    }
  });

  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null);
  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);

  const [enTranslatorMod, setEnTranslatorMod] = useState<Awaited<
    ReturnType<typeof loadEnTranslationsModule>
  > | null>(() => getLoadedEnTranslations());

  // Lazy-load non-Thai translations only when a non-Thai language is active
  useEffect(() => {
    if (lang === 'th') return;
    let active = true;
    if (!enTranslatorMod) {
      void loadEnTranslationsModule().then((mod) => {
        if (active) setEnTranslatorMod(mod);
      });
    }
    void cmsStore.hydrateTranslations();
    return () => {
      active = false;
    };
  }, [lang, enTranslatorMod]);

  // Trigger re-read whenever Admin CMS updates, hydrate server state on mount, and re-sync on resume/focus
  useEffect(() => {
    let lastTabSyncAt = 0;
    const triggerCoalescedTabSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (cmsStore.isRealtimeConnected()) return;
      const now = Date.now();
      if (now - lastTabSyncAt < 8_000) return;
      lastTabSyncAt = now;
      void cmsStore.hydrateFromServer();
    };
    const onCmsUpdated = () => setCmsVersion((prev) => prev + 1);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerCoalescedTabSync();
      }
    };
    window.addEventListener('pfd-cms-updated', onCmsUpdated);
    window.addEventListener('online', triggerCoalescedTabSync);
    window.addEventListener('focus', triggerCoalescedTabSync);
    window.addEventListener('pageshow', triggerCoalescedTabSync);
    document.addEventListener('visibilitychange', onVisibilityChange);
    void cmsStore.hydrateFromServer();
    const unsubscribeRealtime = cmsStore.subscribeRealtimeSync();
    return () => {
      unsubscribeRealtime();
      window.removeEventListener('pfd-cms-updated', onCmsUpdated);
      window.removeEventListener('online', triggerCoalescedTabSync);
      window.removeEventListener('focus', triggerCoalescedTabSync);
      window.removeEventListener('pageshow', triggerCoalescedTabSync);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    let cancelled = false;
    let idleId: number | undefined;
    let timer: number | undefined;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const warmPublicResources = () => {
      if (cancelled) return;
      void loadEnTranslationsModule().catch(() => null);
      void import('./components/AutoTranslateEngine').catch(() => null);
      void cmsStore.hydrateTranslations();
      if (pathname === '/') {
        void import('./components/DiceRollGimmick').catch(() => null);
        void import('./components/ScheduleSection').catch(() => null);
        void import('./components/WorksSection').catch(() => null);
        void import('./components/DiceMerchSection').catch(() => null);
        void import('./components/ArtistInfoSection').catch(() => null);
        void import('./components/Footer').catch(() => null);
      }
    };

    const scheduleWarmup = () => {
      if (cancelled) return;
      if (typeof w.requestIdleCallback === 'function') {
        idleId = w.requestIdleCallback(warmPublicResources, { timeout: 1500 });
      } else {
        timer = window.setTimeout(warmPublicResources, 450);
      }
    };

    if (document.readyState === 'complete') {
      scheduleWarmup();
      return () => {
        cancelled = true;
        if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
        if (timer !== undefined) window.clearTimeout(timer);
      };
    }

    const onLoad = () => scheduleWarmup();
    window.addEventListener('load', onLoad, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', onLoad);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      void cmsStore.hydrateFromServer({ force: true });
    }
  }, [pathname]);

  const lastTrackedPathRef = useRef<string>('');
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || pathname.startsWith('/api')) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    void fetch('/backend/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => {});
  }, [pathname]);


  const {
    siteSettings,
    navigation,
    homepage,
    news,
    schedules,
    workBlocks,
    works,
    diceBlocks,
    artistInfo,
    notificationConfig,
    systemNotices,
  } = useMemo(() => {
    void cmsVersion;
    const rawSettings = contentRepository.getSiteSettings();
    const rawNavigation = contentRepository.getNavigation();
    const rawHomepage = contentRepository.getHomepageConfig();
    const rawNews = contentRepository.getPublishedNews();
    const rawSchedules = contentRepository.getSchedules();
    const rawWorkBlocks = contentRepository.getWorkCategoryBlocks();
    const rawWorks = contentRepository.getWorks();
    const rawDiceBlocks = contentRepository.getDiceCategoryBlocks();
    const rawArtistInfo = contentRepository.getArtistInformation();
    const rawNotificationConfig = cmsStore.getNotificationCenterConfig();
    const rawSystemNotices = cmsStore.getSystemNotices();

    if (lang === 'th' || !enTranslatorMod) {
      return {
        siteSettings: rawSettings,
        navigation: rawNavigation,
        homepage: rawHomepage,
        news: rawNews,
        schedules: rawSchedules,
        workBlocks: rawWorkBlocks,
        works: rawWorks,
        diceBlocks: rawDiceBlocks,
        artistInfo: rawArtistInfo,
        notificationConfig: rawNotificationConfig,
        systemNotices: rawSystemNotices,
      };
    }

    const tr = enTranslatorMod;
    return {
      siteSettings: tr.localizeSiteSettings(rawSettings, lang),
      navigation: {
        menuItems: tr.localizeMenuItems(rawNavigation.menuItems, lang),
        megaMenuColumns: tr.localizeMegaColumns(rawNavigation.megaMenuColumns, lang),
        megaMenuSpotlights: tr.localizeSpotlights(rawNavigation.megaMenuSpotlights, lang),
      },
      homepage: {
        ...rawHomepage,
        todayUpdates: tr.localizeTodayUpdates(rawHomepage.todayUpdates, lang),
        dicePicks: tr.localizeDicePicks(rawHomepage.dicePicks, lang),
      },
      news: tr.localizeNewsItems(rawNews, lang),
      schedules: tr.localizeSchedules(rawSchedules, lang),
      workBlocks: tr.localizeWorkBlocks(rawWorkBlocks, lang),
      works: tr.localizeWorkItems(rawWorks, lang),
      diceBlocks: tr.localizeDiceBlocks(rawDiceBlocks, lang),
      artistInfo: {
        members: tr.localizeMembers(rawArtistInfo.members, lang),
        facts: tr.localizeFacts(rawArtistInfo.facts, lang),
      },
      notificationConfig: rawNotificationConfig,
      systemNotices: rawSystemNotices,
    };
  }, [cmsVersion, lang, enTranslatorMod]);

  // Title, OpenGraph, Twitter, canonical, and robots meta are kept synced in the pathname effect above.

  // Resolve active modals or direct schedule URLs (/schedule/:id)
  const routeScheduleEvent = useMemo(() => {
    if (!pathname.startsWith('/schedule/')) return null;
    const raw = pathname.slice('/schedule/'.length).trim();
    if (!raw || raw.includes('/')) return null;
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }
    return schedules.find((s) => s.id === decoded || s.id === raw) ?? null;
  }, [pathname, schedules]);

  const activeEvent = selectedEvent
    ? schedules.find((s) => s.id === selectedEvent.id) ?? selectedEvent
    : routeScheduleEvent;
  const activeWork = selectedWork
    ? works.find((w) => w.id === selectedWork.id) ?? selectedWork
    : null;

  useEffect(() => {
    if (isDiceTubeRoutePath(pathname) || isBlogRoutePath(pathname)) return;
    const normalizePathSeg = (p: string, prefix: string) => {
      if (!p.startsWith(prefix)) return null;
      const raw = p.slice(prefix.length).trim();
      if (!raw || raw.includes('/')) return null;
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    };

    const scheduleRouteSeg = normalizePathSeg(pathname, '/schedule/');
    const routeScheduleMatch = scheduleRouteSeg
      ? schedules.find(
          (s) => s.id === scheduleRouteSeg || encodeURIComponent(s.id) === scheduleRouteSeg
        ) ?? null
      : null;

    const knownStaticOrPrefix =
      pathname === '/' ||
      isBlogExternalPath(pathname) ||
      pathname === '/about' ||
      pathname === '/contact' ||
      pathname === '/terms' ||
      pathname === '/terms-of-service' ||
      pathname === '/privacy' ||
      pathname === '/privacy-policy' ||
      pathname === '/disclaimer' ||
      pathname === '/copyright' ||
      pathname === '/copyright-policy' ||
      pathname === '/apps' ||
      pathname === '/app' ||
      pathname === '/help' ||
      pathname === '/status' ||
      pathname === '/search' ||
      pathname === '/prize-guide' ||
      pathname === '/fanbase' ||
      pathname === '/fanbases' ||
      pathname === '/fanchant' ||
      pathname === '/roadmap' ||
      pathname === '/extension' ||
      pathname.startsWith('/extension/') ||
      pathname === '/dice-live-count' ||
      pathname === '/dice-mv-counter' ||
      pathname === '/mv-counter' ||
      pathname === '/letter-to-sonray' ||
      pathname === '/schedule' ||
      pathname === '/works' ||
      pathname === '/works/music' ||
      pathname === '/works/albums' ||
      pathname === '/dice' ||
      pathname.startsWith('/dice/') ||
      pathname === '/information' ||
      isDiceTubeRoutePath(pathname) ||
      isBlogRoutePath(pathname) ||
      isLittleGalaxyRoutePath(pathname) ||
      isGalleryRoutePath(pathname) ||
      isFansubExternalPath(pathname) ||
      pathname === '/login' ||
      pathname === '/signup' ||
      pathname === '/forgot-password' ||
      pathname === '/dashboard' ||
      pathname === '/account' ||
      pathname === '/admin' ||
      pathname.startsWith('/admin/');

    const isUnknownRoute = !knownStaticOrPrefix && !routeScheduleMatch;

    const seoMeta =
      activeEvent && (pathname === '/schedule' || pathname.startsWith('/schedule/'))
        ? buildScheduleItemSeoMeta(activeEvent)
        : routeScheduleMatch
          ? buildScheduleItemSeoMeta(routeScheduleMatch)
          : getRouteSeoMeta(pathname, isUnknownRoute);

    document.title = seoMeta.title;

    const origin =
      window.location.hostname.includes('prizefordice.com')
        ? 'https://prizefordice.com'
        : window.location.origin;
    const canonicalUrl = `${origin}${seoMeta.canonicalPath}`;
    const rawOgImg = seoMeta.ogImage?.trim() || '';
    const isVideoOgImg = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(rawOgImg);
    const resolvedOgImg =
      rawOgImg && !rawOgImg.startsWith('data:') && !isVideoOgImg
        ? /^https?:\/\//i.test(rawOgImg)
          ? rawOgImg
          : rawOgImg.startsWith('/')
            ? `${origin}${rawOgImg}`
            : `${origin}/pwa-512x512.png`
        : `${origin}/pwa-512x512.png`;

    const setMeta = (selector: string, attrName: 'name' | 'property', attrKey: string, val: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrKey);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };

    setMeta('meta[name="description"]', 'name', 'description', seoMeta.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', seoMeta.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', seoMeta.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMeta('meta[property="og:type"]', 'property', 'og:type', seoMeta.ogType || 'website');
    setMeta('meta[property="og:image"]', 'property', 'og:image', resolvedOgImg);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seoMeta.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seoMeta.description);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedOgImg);

    const existingRobots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (seoMeta.noIndex) {
      if (existingRobots) {
        existingRobots.setAttribute('content', 'noindex, nofollow');
      } else {
        const robotsEl = document.createElement('meta');
        robotsEl.name = 'robots';
        robotsEl.content = 'noindex, nofollow';
        document.head.appendChild(robotsEl);
      }
    } else if (existingRobots) {
      existingRobots.remove();
    }

    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalUrl;
  }, [pathname, activeEvent, schedules]);

  useEffect(() => {
    if (isDiceTubeRoutePath(pathname) || isBlogRoutePath(pathname)) return;
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColor = isStandalone
      ? isDark
        ? '#0C1411'
        : '#FAF3E8'
      : isDark
        ? '#0C1411'
        : '#FBF7F0';
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = themeColor;
    });
  }, [isDark, isStandalone, pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isStandalone) {
      document.documentElement.dataset.appMode = 'standalone';
    } else {
      delete document.documentElement.dataset.appMode;
    }
  }, [isStandalone]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isFansubExternalPath(pathname)) {
      window.location.replace(FANSUB_EXTERNAL_URL);
    } else if (isLegacyBlogTestPath(pathname)) {
      const next = pathname.replace(/^\/blog-test/, '/blog') + window.location.search;
      window.history.replaceState({}, '', next);
      setPathname(pathname.replace(/^\/blog-test/, '/blog'));
    } else if (isBlogExternalPath(pathname)) {
      window.history.replaceState({}, '', BLOG_INTERNAL_PATH);
      setPathname(BLOG_INTERNAL_PATH);
    }
  }, [pathname]);

  useEffect(() => {
    const onWindowError = (event: ErrorEvent) => {
      if (!event?.message) return;
      reportClientError(event.message, event.error?.stack, 'window-error');
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg =
        typeof reason === 'string'
          ? reason
          : reason instanceof Error
            ? reason.message
            : 'Unhandled Promise Rejection';
      const stack = reason instanceof Error ? reason.stack : undefined;
      reportClientError(msg, stack, 'unhandled-rejection');
    };
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  const handleSelectScheduleEvent = useCallback(
    (event: ScheduleEvent | null) => {
      setSelectedEvent(event);
      if (pathname === '/schedule' || pathname.startsWith('/schedule/')) {
        const nextPath = event
          ? toBrowserHistoryPath(`/schedule/${encodeURIComponent(event.id)}`)
          : toBrowserHistoryPath('/schedule');
        if (window.location.pathname !== nextPath) {
          window.history.replaceState({}, '', nextPath);
        }
        setPathname(event ? `/schedule/${event.id}` : '/schedule');
      }
    },
    [pathname]
  );

  const navigateTo = useCallback(
    (nextTarget: string, targetItemId?: string) => {
      const trimmed = nextTarget.trim();
      if (isBlogTargetUrl(trimmed)) {
        const nextPath =
          trimmed.startsWith('/blog') && !trimmed.startsWith('/blog-test')
            ? trimmed
            : trimmed.startsWith('/blog-test')
              ? trimmed.replace(/^\/blog-test/, '/blog')
              : BLOG_INTERNAL_PATH;
        const browserUrl = toBrowserHistoryPath(nextPath);
        window.history.pushState({}, '', browserUrl);
        setPathname(normalizePath(nextPath.split('?')[0]));
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        return;
      }
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        const a = document.createElement('a');
        a.href = trimmed;
        a.target = '_blank';
        a.rel = 'noreferrer';
        a.click();
        return;
      }

      const target = trimmed.startsWith('#') ? `/${trimmed.slice(1)}` : trimmed;
      const hashIdx = target.indexOf('#');
      const targetWithoutHash = hashIdx >= 0 ? target.slice(0, hashIdx) : target;
      const targetHash = hashIdx >= 0 ? target.slice(hashIdx + 1).trim() : '';
      const [targetPathOnly, targetSearchRaw] = targetWithoutHash.split('?');
      const normalized = normalizePath(targetPathOnly || '/');
      if (isFansubExternalPath(normalized)) {
        const a = document.createElement('a');
        a.href = FANSUB_EXTERNAL_URL;
        a.target = '_blank';
        a.rel = 'noreferrer';
        a.click();
        return;
      }

      const queryParams = new URLSearchParams(targetSearchRaw || '');
      const queryItemId = queryParams.get('item') || undefined;
      const effectiveItemId = targetItemId || queryItemId;

      const serializedQuery = queryParams.toString();
      const browserPath = toBrowserHistoryPath(normalized);
      const nextUrlBase = serializedQuery ? `${browserPath}?${serializedQuery}` : browserPath;
      const nextUrlWithQuery = targetHash ? `${nextUrlBase}#${targetHash}` : nextUrlBase;

      hasNavigatedRef.current = true;
      const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (currentFull !== nextUrlWithQuery) {
        window.history.pushState({}, '', nextUrlWithQuery);
      }
      setPathname((prev) => (prev === normalized ? prev : normalized));
      if (targetHash) {
        const tryScrollToHash = (attemptsLeft: number) => {
          const el = document.getElementById(targetHash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
          if (attemptsLeft > 0) {
            window.setTimeout(() => tryScrollToHash(attemptsLeft - 1), 80);
          }
        };
        window.setTimeout(() => tryScrollToHash(12), 40);
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }

      if (effectiveItemId) {
        const matchedEvent = schedules.find((s) => s.id === effectiveItemId);
        if (matchedEvent) setSelectedEvent(matchedEvent);
        const matchedWork = works.find((w) => w.id === effectiveItemId);
        if (matchedWork) setSelectedWork(matchedWork);
      }
    },
    [schedules, works]
  );

  const handleToggleTheme = useCallback(() => setIsDark((prev) => !prev), []);
  const handleNavigateHome = useCallback(() => navigateTo('/'), [navigateTo]);
  const handleNavigateAdmin = useCallback(() => navigateTo('/admin'), [navigateTo]);
  const handleNavigateAdminLogin = useCallback(() => navigateTo('/admin/login'), [navigateTo]);

  const updateAdminPreviewPref = useCallback((pref: 'preview' | 'maintenance') => {
    setAdminPreviewPref(pref);
    try {
      window.sessionStorage.setItem('pfd_admin_preview_pref', pref);
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  const isMaintenanceEnabled = Boolean(siteSettings.maintenanceMode?.enabled);
  const isAdminAuthenticated =
    adminStatus === 'authenticated' &&
    adminUser !== null &&
    (adminUser.role === 'Editor' ||
      adminUser.role === 'Admin' ||
      adminUser.role === 'Super Admin');
  const isPreviewIframe =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('adminPreview') === '1';
  const isAdminPreviewActive = isAdminAuthenticated && adminPreviewPref !== 'maintenance';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const shouldShowMaintenanceScreen =
    !isAdminRoute && !isPreviewIframe && isMaintenanceEnabled && !isAdminPreviewActive;

  useEffect(() => {
    cmsStore.setAdminPreviewRuntime(isAdminAuthenticated || isPreviewIframe);
  }, [isAdminAuthenticated, isPreviewIframe]);

  const handleOpenInlineAdminWindow = useCallback(() => {
    if (isAdminAuthenticated) {
      window.dispatchEvent(new CustomEvent('pfd-open-live-admin'));
    } else {
      setIsInlineAdminAuthOpen(true);
    }
  }, [isAdminAuthenticated]);

  useEffect(() => {
    const onOpenInlineAuth = () => {
      handleOpenInlineAdminWindow();
    };
    window.addEventListener('pfd-open-inline-admin-auth', onOpenInlineAuth);
    return () => window.removeEventListener('pfd-open-inline-admin-auth', onOpenInlineAuth);
  }, [handleOpenInlineAdminWindow]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
      if (!isEditable && (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigateTo('/admin');
        return;
      }
      if (pathname.startsWith('/admin')) return;
      if (!isEditable && (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleOpenInlineAdminWindow();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [pathname, navigateTo, handleOpenInlineAdminWindow]);

  const renderPublicPage = () => {
    if (pathname === '/search') {
      return (
        <SearchPage
          onSelectNews={() => navigateTo(BLOG_INTERNAL_PATH)}
          onSelectSchedule={(item) => navigateTo('/schedule', item.id)}
          onSelectWork={(item) => navigateTo(`/works/${item.categorySlug}`, item.id)}
          onNavigate={(path) => navigateTo(path)}
        />
      );
    }

    if (pathname === '/prize-guide') {
      return <PrizeGuidePage onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/fanbase' || pathname === '/fanbases') {
      return <FanbasePage onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/fanchant') {
      return <FanchantPage onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/roadmap') {
      return <RoadmapPage onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/about') {
      return <AboutWebsitePage settings={siteSettings} onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/contact') {
      return <ContactPage settings={siteSettings} onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/apps' || pathname === '/app') {
      return (
        <AppsPage
          websiteLogo={siteSettings.websiteLogo}
          onNavigate={(path) => navigateTo(path)}
        />
      );
    }

    if (pathname === '/help') {
      return <HelpPage settings={siteSettings} onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/status') {
      return <SystemStatusPage onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/login') {
      return <MemberLoginPage initialMode="signin" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/signup') {
      return <MemberLoginPage initialMode="signup" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/forgot-password') {
      return <MemberLoginPage initialMode="forgot" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/terms' || pathname === '/terms-of-service') {
      return <LegalDocumentPage docType="terms" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/privacy' || pathname === '/privacy-policy') {
      return <LegalDocumentPage docType="privacy" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/disclaimer') {
      return <LegalDocumentPage docType="disclaimer" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/copyright' || pathname === '/copyright-policy') {
      return <LegalDocumentPage docType="copyright" onNavigate={(path) => navigateTo(path)} />;
    }

    if (pathname === '/letter-to-sonray') {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', '/');
      }
      return null;
    }

    if (pathname === '/extension') {
      return <ExtensionHubPage onNavigate={(path) => navigateTo(path)} />;
    }
    if (pathname === '/extension/dice-chart' || pathname.startsWith('/extension/dice-chart/')) {
      return <DiceChartPage pathname={pathname} onNavigate={(path) => navigateTo(path)} />;
    }
    if (
      pathname === '/extension/dice-live-count' ||
      pathname === '/dice-live-count' ||
      pathname === '/dice-mv-counter' ||
      pathname === '/extension/dice-mv-counter' ||
      pathname === '/mv-counter'
    ) {
      return <DiceMvViewCounterPage onNavigate={(path) => navigateTo(path)} />;
    }


    if (pathname === '/schedule' || (pathname.startsWith('/schedule/') && routeScheduleEvent)) {
      return (
        <ScheduleSection
          events={schedules}
          members={artistInfo.members}
          selectedEvent={activeEvent}
          onSelectEvent={handleSelectScheduleEvent}
          isFullPage
        />
      );
    }

    if (pathname === '/works' || pathname.startsWith('/works/')) {
      const slugCandidate = pathname.replace('/works/', '') as WorkSectionSlug;
      const activeSlug =
        pathname !== '/works' && WORK_SECTION_SLUGS.includes(slugCandidate)
          ? slugCandidate
          : undefined;

      return (
        <WorksSection
          blocks={workBlocks}
          items={works}
          activeSlug={activeSlug}
          selectedWork={activeWork}
          onSelectWork={setSelectedWork}
          onNavigateWorks={(path) => navigateTo(path)}
          isFullPage
        />
      );
    }

    if (pathname === '/dashboard' || pathname === '/account') {
      return <MemberDashboardPage onNavigate={navigateTo} />;
    }

    if (isFansubExternalPath(pathname)) {
      return null;
    }

    if (isBlogExternalPath(pathname)) {
      return null;
    }

    if (
      pathname === '/dice' ||
      pathname.startsWith('/dice/') ||
      pathname === '/information'
    ) {
      let subPage: DiceSubPage = 'hub';
      if (pathname === '/dice/members') subPage = 'members';
      else if (pathname === '/dice/information' || pathname === '/dice/history' || pathname === '/information')
        subPage = 'information';
      else if (pathname === '/dice/about' || pathname === '/dice/meaning') subPage = 'about';

      return (
        <DicePages
          subPage={subPage}
          diceBlocks={diceBlocks}
          members={artistInfo.members}
          facts={artistInfo.facts}
          socialLinks={OFFICIAL_DICE_SOCIAL_LINKS}
          artistLogo={siteSettings.artistLogo}
          onNavigate={(path) => navigateTo(path)}
        />
      );
    }

    if (pathname !== '/') {
      return (
        <section className="pt-32 pb-24 px-4 sm:px-6 max-w-3xl mx-auto">
          <div className="rounded-3xl pfd-glass-surface p-8 sm:p-10 text-center space-y-5">
            <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#A52B35] dark:text-[#DEC084]">
              HTTP 404 · PAGE NOT FOUND
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7]">
              {lang === 'th' ? 'ไม่พบหน้าที่คุณต้องการ' : 'Page Not Found'}
            </h1>
            <p className="text-sm text-[#62544A] dark:text-[#BEB3A2]">
              {lang === 'th'
                ? `ไม่มีหน้า "${pathname}" บนเว็บไซต์ PRIZE FOR DICE กรุณาเลือกกลับไปยังหน้าหลักหรือค้นหาข้อมูล`
                : `No page exists at "${pathname}". Return to the homepage or use search.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="px-6 py-2.5 rounded-full bg-[#A52B35]/95 hover:bg-[#8A222B] backdrop-blur-md text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors shadow-[0_12px_28px_-10px_rgba(165,43,53,0.48)]"
              >
                {lang === 'th' ? 'กลับหน้าหลัก' : 'Back to Home'}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/search')}
                className="px-6 py-2.5 rounded-full pfd-glass-btn text-[#1F4234] dark:text-[#DEC084] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              >
                {lang === 'th' ? 'ค้นหาข้อมูลในเว็บ' : 'Search Platform'}
              </button>
            </div>
          </div>
        </section>
      );
    }

    const hasVisibleHero =
      homepage.heroBanners.length > 0 && homepage.sections.some((s) => s.id === 'hero');

    return (
      <>
        {isStandalone && (
          <NativeMobileHome
            banners={homepage.heroBanners}
            todayUpdates={homepage.todayUpdates}
            dicePicks={homepage.dicePicks}
            schedules={schedules}
            workBlocks={workBlocks}
            works={works}
            members={artistInfo.members}
            artistLogo={siteSettings.artistLogo}
            socialLinks={OFFICIAL_DICE_SOCIAL_LINKS}
            onNavigate={(path, targetId) => navigateTo(path, targetId)}
          />
        )}
        <div
          className={`${isStandalone ? 'hidden lg:block ' : ''}${hasVisibleHero ? '' : 'pt-20 sm:pt-28'}`.trim() || undefined}
        >
        {homepage.sections.map((section) => {
          switch (section.id) {
            case 'hero':
              return (
                <div key="hero" data-live-section="hero" data-live-label="แบนเนอร์หลัก (Hero)">
                  <HeroBanner
                    banners={homepage.heroBanners}
                    onNavigateInternal={(path) => navigateTo(path)}
                  />
                  <WinterGreetingStrip isEn={lang !== 'th'} />
                </div>
              );
            case 'today-update':
              return (
                <div
                  key="today-update"
                  data-live-section="today-update"
                  data-live-label="Today Update"
                >
                  <TodayUpdateSection
                    items={homepage.todayUpdates}
                    websiteLogo={siteSettings.websiteLogo}
                    onNavigate={(path) => navigateTo(path)}
                  />
                </div>
              );
            case 'dice-roll':
              return (
                <div
                  key="dice-roll"
                  data-live-section="dice-roll"
                  data-live-label="ลูกเต๋าหน้าแรก (Dice Stage)"
                >
                  <Suspense fallback={<div className="min-h-[220px]" />}>
                    <DiceRollGimmick
                      picks={homepage.dicePicks}
                      onNavigate={(path) => navigateTo(path)}
                    />
                  </Suspense>
                </div>
              );
            case 'schedule':
              return (
                <div
                  key="schedule"
                  data-live-section="schedule"
                  data-live-label="ตารางงาน (#DICESCHEDULE)"
                >
                  <Suspense fallback={<div className="min-h-[260px]" />}>
                    <ScheduleSection
                      events={schedules}
                      members={artistInfo.members}
                      selectedEvent={activeEvent}
                      onSelectEvent={setSelectedEvent}
                      onOpenFullPage={() => navigateTo('/schedule')}
                    />
                  </Suspense>
                </div>
              );

            case 'works':
              return (
                <div
                  key="works"
                  data-live-section="works"
                  data-live-label="ผลงาน & อัลบั้ม (Works)"
                >
                  <Suspense fallback={<div className="min-h-[260px]" />}>
                    <WorksSection
                      blocks={workBlocks}
                      items={works}
                      selectedWork={activeWork}
                      onSelectWork={setSelectedWork}
                      onNavigateWorks={(path) => navigateTo(path)}
                    />
                  </Suspense>
                </div>
              );
            case 'information':
              return (
                <div key="information-and-merch">
                  <div
                    data-live-section="information"
                    data-live-label="ข้อมูลศิลปิน & เมมเบอร์"
                  >
                    <Suspense fallback={<div className="min-h-[260px]" />}>
                      <ArtistInfoSection
                        members={artistInfo.members}
                        facts={artistInfo.facts}
                        socialLinks={OFFICIAL_DICE_SOCIAL_LINKS}
                        artistLogo={siteSettings.artistLogo}
                        onOpenFullPage={() => navigateTo('/dice/members')}
                      />
                    </Suspense>
                  </div>
                  <div
                    data-live-section="official-merch"
                    data-live-label="สินค้าทางการ (Official Merch)"
                  >
                    <Suspense fallback={<div className="min-h-[260px]" />}>
                      <DiceMerchSection />
                    </Suspense>
                  </div>
                </div>
              );
            default:
              return null;
          }
        })}
        </div>
      </>
    );
  };

  return (
    <>
      {pathname === '/admin/login' ? (
        <Suspense fallback={<div className="min-h-screen bg-[#0C1411]" />}>
          <AdminLoginPage
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            onNavigateHome={handleNavigateHome}
            onNavigateDashboard={handleNavigateAdmin}
          />
        </Suspense>
      ) : pathname === '/admin' || pathname.startsWith('/admin/') ? (
        <ProtectedAdminRoute onRedirectToLogin={handleNavigateAdminLogin}>
          <Suspense fallback={<div className="min-h-screen bg-[#FBF7F0] dark:bg-[#0C1411]" />}>
            <AdminDashboardPage
              isDark={isDark}
              onToggleTheme={handleToggleTheme}
              onNavigateHome={handleNavigateHome}
            />
          </Suspense>
        </ProtectedAdminRoute>
      ) : isDiceTubeRoutePath(pathname) ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FBF7F0] dark:bg-[#0C1411] flex items-center justify-center text-sm font-semibold text-[#A52B35] dark:text-[#DEC084]">
              Loading DICETUBE...
            </div>
          }
        >
          <DiceTubeApp onNavigateMainSite={(p) => navigateTo(p)} />
        </Suspense>
      ) : isBlogRoutePath(pathname) ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-white text-[#241C18] flex items-center justify-center text-xs font-bold tracking-[0.22em] uppercase">
              LOADING BLOG...
            </div>
          }
        >
          <BlogTestApp onNavigateMainSite={(p) => navigateTo(p)} />
        </Suspense>
      ) : shouldShowMaintenanceScreen ? (
        <Suspense fallback={<div className="min-h-screen bg-[#0C1411]" />}>
          <MaintenanceScreen
            settings={siteSettings}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            onEnterAdminPreview={() => updateAdminPreviewPref('preview')}
            onNavigateAdmin={handleNavigateAdmin}
            onNavigateAdminLogin={handleNavigateAdminLogin}
          />
        </Suspense>
      ) : isLittleGalaxyRoutePath(pathname) || isGalleryRoutePath(pathname) ? (
        <Suspense fallback={<div className="min-h-screen bg-white dark:bg-[#0C1411]" />}>
          <FeatureMaintenancePage />
        </Suspense>
      ) : (
        <div className="relative min-h-screen bg-[linear-gradient(135deg,#FBF7F0_0%,#F6EEE1_42%,#F2ECE4_74%,#F7EBE8_100%)] dark:bg-[linear-gradient(135deg,#0C1411_0%,#111E19_45%,#0F1B17_78%,#1A1314_100%)] text-[#241C18] dark:text-[#F7F1E7] flex flex-col">
          <DiceBackgroundDecor />

          <div className={isStandalone ? 'hidden lg:block' : undefined}>
            <FloatingHeader
              currentPath={pathname}
              websiteLogo={siteSettings.websiteLogo}
              mediaSizing={siteSettings.mediaSizing}
              menuItems={navigation.menuItems}
              megaColumns={navigation.megaMenuColumns}
              spotlights={navigation.megaMenuSpotlights}
              todayUpdates={homepage.todayUpdates}
              news={news}
              schedules={schedules}
              systemNotices={systemNotices}
              notificationConfig={notificationConfig}
              isDark={isDark}
              onToggleTheme={handleToggleTheme}
              onOpenSearch={() => navigateTo('/search')}
              onNavigatePage={navigateTo}
            />
          </div>

          {isStandalone && (
            <NativeMobileAppShell
              currentPath={pathname}
              settings={siteSettings}
              todayUpdates={homepage.todayUpdates}
              news={news}
              schedules={schedules}
              systemNotices={systemNotices}
              notificationConfig={notificationConfig}
              isDark={isDark}
              onToggleTheme={handleToggleTheme}
              onOpenSearch={() => navigateTo('/search')}
              onNavigatePage={navigateTo}
            />
          )}

          <main
            className={`relative flex-1 ${
              isStandalone
                ? `pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0 ${
                    pathname !== '/' ||
                    !(homepage.heroBanners.length > 0 && homepage.sections.some((s) => s.id === 'hero'))
                      ? 'pt-[env(safe-area-inset-top)] lg:pt-0'
                      : ''
                  }`
                : ''
            }`}
          >
            <Suspense fallback={<div className="min-h-[60vh]" />}>
              <RouteErrorBoundary resetKey={pathname} onResetHome={handleNavigateHome}>
                <motion.div
                  key={pathname}
                  data-live-section={pathname !== '/' ? 'page-content' : undefined}
                  data-live-label={pathname !== '/' ? 'เนื้อหาหน้านี้ (แก้ไขสด)' : undefined}
                  initial={
                    hasNavigatedRef.current
                      ? isStandalone
                        ? { opacity: 0, y: 6 }
                        : { opacity: 0, y: 12 }
                      : false
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: isStandalone ? 0.18 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                >
                  {renderPublicPage()}
                </motion.div>
              </RouteErrorBoundary>
            </Suspense>
          </main>

          <div
            data-live-section="footer"
            data-live-label="Footer & ข้อมูลเว็บไซต์"
            className={isStandalone ? 'hidden lg:block' : undefined}
          >
            <Suspense fallback={null}>
              <Footer
                settings={siteSettings}
                columns={navigation.megaMenuColumns}
                onNavigate={(href) => navigateTo(href)}
                onOpenAdmin={handleOpenInlineAdminWindow}
              />
            </Suspense>
          </div>

          <Suspense fallback={null}>
            <CookieConsentBanner onNavigate={(path) => navigateTo(path)} />
          </Suspense>

          {isSearchOpen && (
            <Suspense fallback={null}>
              <SearchModal
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
                onSelectNews={() => {
                  navigateTo(BLOG_INTERNAL_PATH);
                }}
                onSelectSchedule={(item) => {
                  navigateTo('/schedule', item.id);
                }}
                onSelectWork={(item) => {
                  navigateTo(`/works/${item.categorySlug}`, item.id);
                }}
                onJumpToSection={(target) => navigateTo(target)}
              />
            </Suspense>
          )}

          <Suspense fallback={null}>
            <MemberPortalModal onNavigate={(path) => navigateTo(path)} />
          </Suspense>
        </div>
      )}

      {!isAdminRoute && !isPreviewIframe && isMaintenanceEnabled && isAdminPreviewActive && (
        <Suspense fallback={null}>
          <AdminMaintenancePreviewBar
            onShowMaintenanceScreen={() => updateAdminPreviewPref('maintenance')}
            onNavigateAdmin={handleNavigateAdmin}
          />
        </Suspense>
      )}

      {isAdminAuthenticated && !isAdminRoute && !isPreviewIframe && !shouldShowMaintenanceScreen && (
        <Suspense fallback={null}>
          <LiveSiteEditor pathname={pathname} onOpenAdminDashboard={handleNavigateAdmin} />
        </Suspense>
      )}

      {isInlineAdminAuthOpen && !isAdminRoute && !isPreviewIframe && (
        <Suspense fallback={null}>
          <InlineAdminAuthModal
            isOpen={isInlineAdminAuthOpen}
            onClose={() => setIsInlineAdminAuthOpen(false)}
            onSuccess={() => {
              try {
                window.sessionStorage.setItem('pfd_live_edit_mode', '1');
              } catch {
                // Ignore
              }
              window.setTimeout(() => {
                window.dispatchEvent(new CustomEvent('pfd-open-live-admin'));
              }, 80);
            }}
            onOpenFullAdminPage={handleNavigateAdminLogin}
          />
        </Suspense>
      )}

      {!isPreviewIframe && (
        <BackgroundMusicPlayer
          suppressed={
            isAdminRoute ||
            isDiceTubeRoutePath(pathname) ||
            isLittleGalaxyRoutePath(pathname) ||
            pathname === '/game' ||
            pathname.startsWith('/game/') ||
            shouldShowMaintenanceScreen
          }
          isStandalone={isStandalone}
        />
      )}

      <OfflineIndicator />
      <PWAInstallGuideModal />
    </>
  );
}

function AutoTranslateGate() {
  const { lang } = useLanguage();
  const [hasActivated, setHasActivated] = useState(() => lang !== 'th');

  useEffect(() => {
    if (lang !== 'th' && !hasActivated) {
      setHasActivated(true);
    }
  }, [lang, hasActivated]);

  if (!hasActivated && lang === 'th') return null;
  return (
    <Suspense fallback={null}>
      <AutoTranslateEngine />
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LanguageProvider>
          <AutoTranslateGate />
          <LanguageLoadingOverlay />
          <PWAInstallProvider>
            <MemberAuthProvider>
              <AdminAuthProvider>
                <AppContent />
              </AdminAuthProvider>
            </MemberAuthProvider>
          </PWAInstallProvider>
        </LanguageProvider>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
