import {
  ChevronRight,
  Film,
  Flame,
  Home,
  Loader2,
  PlaySquare,
  Radio,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Component,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  buildCategoryShelves,
  computeCategoryCounts,
  DICETUBE_CATEGORY_GROUPS,
  getCategoryGroupForKey,
  getGroupDescription,
  getGroupLabel,
  partitionMediaByType,
  type DiceTubeCategoryGroupId,
} from './categoryGroups';
import { DiceTubeCategoryBar } from './components/DiceTubeCategoryBar';
import { DiceTubeChannelHeader } from './components/DiceTubeChannelHeader';
import {
  FloatingDiceBackground,
  IntroSplash,
  OfflineIndicator,
} from './components/DiceTubeDecor';
import {
  DiceTubeTermsView,
  InstallAppModal,
  NewVideosToast,
} from './components/DiceTubeModals';
import { DiceTubeSidebar } from './components/DiceTubeSidebar';
import { DiceTubeTopBar } from './components/DiceTubeTopBar';
import { DiceTubeVideoCard } from './components/DiceTubeVideoCard';
import { DiceTubeWatchView } from './components/DiceTubeWatchView';
import {
  DICETUBE_BASE,
  DICETUBE_CANONICAL_ORIGIN,
  DICETUBE_PRIMARY_CHANNEL_ID,
  DICETUBE_TADA_YOUTUBE_URL,
  DICETUBE_YOUTUBE_URL,
  matchesVideoSearch,
} from './constants';
import { DICETUBE_I18N } from './i18n';
import {
  clearWatchHistory,
  getDislikedIds,
  getLikedIds,
  getStoredLang,
  getStoredSidebarCollapsed,
  getStoredTheme,
  getWatchHistory,
  getWatchLaterIds,
  recordWatchHistory,
  setStoredLang,
  setStoredSidebarCollapsed,
  setStoredTheme,
  toggleDislikeVideo,
  toggleLikeVideo,
  toggleWatchLaterId,
} from './storage';
import type {
  DiceTubeCategoryKey,
  DiceTubeChannelInfo,
  DiceTubeChannelResponse,
  DiceTubeChannelStats,
  DiceTubeLang,
  DiceTubeRouteKey,
  DiceTubeSortOrder,
  DiceTubeVideo,
  HistoryEntry,
} from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DEFAULT_CHANNEL: DiceTubeChannelInfo = {
  id: DICETUBE_PRIMARY_CHANNEL_ID,
  title: 'DICE',
  handle: '@dice.sonray & @tadalabels',
  description:
    'คลังรวมวิดีโอ MV เบื้องหลัง VLOG ไลฟ์สด และ Shorts ทั้งหมดของวง DICE',
  avatar:
    'https://prizefordice.com/api/files/pbc_4100000008/kjogvzaaksvky2l/70a3b3a5_ffc0_45a9_93bd_d0d6a72cd7d1_5r6ezr5j3v.webp',
  banner: '',
  subscriberCount: 0,
  viewCount: 0,
  youtubeUrl: DICETUBE_YOUTUBE_URL,
  secondaryChannel: {
    id: 'UChvk1ez0-qeKEn12-CYxrzQ',
    title: 'TADA LABELS',
    handle: '@tadalabels',
    youtubeUrl: DICETUBE_TADA_YOUTUBE_URL,
  },
};

const PAGE_BATCH_SIZE = 24;

class DiceTubeErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl bg-white/75 dark:bg-[#15131E]/80 border border-white/75 dark:border-white/14 p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#22212A] dark:text-white">
            เกิดข้อผิดพลาดชั่วคราวในการแสดงผล
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRetry();
            }}
            className="px-5 py-2 rounded-full bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-bold cursor-pointer"
          >
            ลองโหลดใหม่
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function isDiceTubeRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0];
  return clean === DICETUBE_BASE || clean.startsWith(`${DICETUBE_BASE}/`);
}

function parseRouteFromPathname(pathname: string): DiceTubeRouteKey {
  const clean = (pathname || '/').split('?')[0].replace(/\/+$/, '');
  const sub = clean.startsWith(DICETUBE_BASE)
    ? clean.slice(DICETUBE_BASE.length).replace(/^\/+/, '')
    : '';
  switch (sub) {
    case 'videos':
      return 'videos';
    case 'shorts':
      return 'shorts';
    case 'live':
      return 'live';
    case 'history':
      return 'history';
    case 'watch-later':
      return 'watch-later';
    case 'liked':
      return 'liked';
    case 'terms':
      return 'terms';
    default:
      return 'home';
  }
}

function buildRoutePath(route: DiceTubeRouteKey, videoId?: string | null): string {
  const base = route === 'home' ? `${DICETUBE_BASE}/` : `${DICETUBE_BASE}/${route}`;
  if (videoId) {
    return `${base}?v=${encodeURIComponent(videoId)}`;
  }
  return base;
}

export interface DiceTubeAppProps {
  onNavigateMainSite: (path: string) => void;
}

export default function DiceTubeApp({ onNavigateMainSite }: DiceTubeAppProps) {
  const [lang, setLang] = useState<DiceTubeLang>(() => getStoredLang());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getStoredTheme());
  const isDark = theme === 'dark';
  const copy = DICETUBE_I18N[lang];

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    getStoredSidebarCollapsed()
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [route, setRoute] = useState<DiceTubeRouteKey>(() =>
    parseRouteFromPathname(window.location.pathname)
  );
  const [watchVideoId, setWatchVideoId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('v');
  });

  const [activeGroup, setActiveGroup] = useState<DiceTubeCategoryGroupId>('all');
  const [activeCategory, setActiveCategory] = useState<DiceTubeCategoryKey>('all');
  const [sortOrder, setSortOrder] = useState<DiceTubeSortOrder>('newest');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);

  const [channel, setChannel] = useState<DiceTubeChannelInfo>(DEFAULT_CHANNEL);
  const [stats, setStats] = useState<DiceTubeChannelStats>({
    total: 0,
    videos: 0,
    shorts: 0,
    lives: 0,
  });
  const [videos, setVideos] = useState<DiceTubeVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>(() => getWatchHistory());
  const [watchLaterIds, setWatchLaterIds] = useState<string[]>(() => getWatchLaterIds());
  const [likedIds, setLikedIds] = useState<string[]>(() => getLikedIds());
  const [dislikedIds, setDislikedIds] = useState<string[]>(() => getDislikedIds());

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const [newVideosAlert, setNewVideosAlert] = useState<{
    count: number;
    latest?: DiceTubeVideo;
  }>({ count: 0 });

  const deferredAppliedSearch = useDeferredValue(appliedSearch);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const categoryBarRef = useRef<HTMLDivElement>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  // Apply light/dark class isolated cleanly while DICETUBE is active
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Swap manifest, apple-touch-icon, theme-color, and register scoped SW (/dicetube/)
  useEffect(() => {
    const prevManifest = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    const prevManifestHref = prevManifest?.getAttribute('href') || null;
    let manifestEl = prevManifest;
    if (!manifestEl) {
      manifestEl = document.createElement('link');
      manifestEl.rel = 'manifest';
      document.head.appendChild(manifestEl);
    }
    manifestEl.href = '/dicetube/manifest.webmanifest';

    const appleIcon = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement | null;
    const prevAppleHref = appleIcon?.getAttribute('href') || null;
    if (appleIcon) appleIcon.href = '/dicetube/apple-touch-icon.png';

    const themeMeta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    const prevThemeColor = themeMeta?.getAttribute('content') || null;
    if (themeMeta) themeMeta.content = isDark ? '#0F0E15' : '#FAF9FC';

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/dicetube/sw.js', { scope: '/dicetube/' })
        .catch(() => {});
    }

    return () => {
      if (manifestEl && prevManifestHref) manifestEl.href = prevManifestHref;
      if (appleIcon && prevAppleHref) appleIcon.href = prevAppleHref;
      if (themeMeta && prevThemeColor) themeMeta.content = prevThemeColor;
    };
  }, [isDark]);

  // Online/offline + PWA beforeinstallprompt listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void loadChannelData(false);
    };
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setInstallModalOpen(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser Back/Forward sync for /dicetube/* and ?v=<id>
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromPathname(window.location.pathname));
      const params = new URLSearchParams(window.location.search);
      setWatchVideoId(params.get('v'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadChannelData = useCallback(async (forceRefresh: boolean) => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    if (forceRefresh) setIsSyncing(true);
    setFetchError(null);
    try {
      const url = `/dicetube/api/youtube/channel?query=${DICETUBE_PRIMARY_CHANNEL_ID}${
        forceRefresh ? '&refresh=1' : ''
      }`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as DiceTubeChannelResponse;
      if (!data.ok) {
        throw new Error(data.warning || 'Failed to load YouTube channel');
      }
      if (data.channel) setChannel(data.channel);
      if (data.stats) setStats(data.stats);
      if (Array.isArray(data.videos)) setVideos(data.videos);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setFetchError(
        err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลวิดีโอได้ในขณะนี้'
      );
    } finally {
      if (fetchAbortRef.current === controller) {
        fetchAbortRef.current = null;
        setIsLoading(false);
        setIsSyncing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadChannelData(false);
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [loadChannelData]);

  // Real-time SSE notifications when new videos drop
  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource(
      `/dicetube/api/youtube/stream?channelId=${DICETUBE_PRIMARY_CHANNEL_ID}`
    );
    const onNewVideos = (evt: MessageEvent) => {
      try {
        const payload = JSON.parse(evt.data) as {
          count?: number;
          videos?: DiceTubeVideo[];
        };
        if (payload.count && payload.count > 0) {
          setNewVideosAlert({
            count: payload.count,
            latest: payload.videos?.[0],
          });
          void loadChannelData(false);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };
    es.addEventListener('new_videos', onNewVideos as EventListener);
    return () => {
      es.removeEventListener('new_videos', onNewVideos as EventListener);
      es.close();
    };
  }, [loadChannelData]);

  // Active watch video object
  const activeVideo = useMemo(
    () => (watchVideoId ? videos.find((v) => v.id === watchVideoId) || null : null),
    [videos, watchVideoId]
  );

  // Dynamic SEO Meta + Canonical + JSON-LD (WebSite + SiteNavigationElement)
  useEffect(() => {
    const titleMap: Record<DiceTubeRouteKey, string> = {
      home: 'DICETUBE | คลังรวมวิดีโอวง DICE (@dice.sonray & @tadalabels)',
      videos: 'วิดีโอทั้งหมด | DICETUBE',
      shorts: 'YouTube Shorts | DICETUBE',
      live: 'ไลฟ์สดที่ผ่านมา | DICETUBE',
      history: 'ประวัติการรับชม | DICETUBE',
      'watch-later': 'ดูภายหลัง | DICETUBE',
      liked: 'วิดีโอที่ถูกใจ | DICETUBE',
      terms: 'ข้อกำหนดการใช้งาน | DICETUBE',
    };
    const title = activeVideo ? `${activeVideo.title} | DICETUBE` : titleMap[route];
    const desc = activeVideo?.description?.slice(0, 160) ||
      'คลังรวมวิดีโอ MV เบื้องหลัง VLOG ไลฟ์สด และ Shorts ทั้งหมดของวง DICE (@dice.sonray และ @tadalabels)';
    const canonical = activeVideo
      ? `${DICETUBE_CANONICAL_ORIGIN}/?v=${encodeURIComponent(activeVideo.id)}`
      : route === 'home'
        ? `${DICETUBE_CANONICAL_ORIGIN}/`
        : `${DICETUBE_CANONICAL_ORIGIN}/${route}`;

    document.title = title;
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, val: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
    if (activeVideo?.thumbnailHigh) {
      setMeta('meta[property="og:image"]', 'property', 'og:image', activeVideo.thumbnailHigh);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', activeVideo.thumbnailHigh);
    }
    let canEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canEl) {
      canEl = document.createElement('link');
      canEl.rel = 'canonical';
      document.head.appendChild(canEl);
    }
    canEl.href = canonical;

    const ldId = 'dicetube-jsonld';
    let ldEl = document.getElementById(ldId) as HTMLScriptElement | null;
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = ldId;
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: 'DICETUBE',
          url: `${DICETUBE_CANONICAL_ORIGIN}/`,
          description: desc,
          inLanguage: ['th', 'en'],
        },
        {
          '@type': 'SiteNavigationElement',
          name: ['วิดีโอทั้งหมด', 'Shorts', 'ไลฟ์สดที่ผ่านมา', 'ข้อกำหนดการใช้งาน'],
          url: [
            `${DICETUBE_CANONICAL_ORIGIN}/videos`,
            `${DICETUBE_CANONICAL_ORIGIN}/shorts`,
            `${DICETUBE_CANONICAL_ORIGIN}/live`,
            `${DICETUBE_CANONICAL_ORIGIN}/terms`,
          ],
        },
      ],
    });

    return () => {
      document.getElementById(ldId)?.remove();
    };
  }, [route, activeVideo]);

  const navigateRoute = useCallback((nextRoute: DiceTubeRouteKey) => {
    const nextPath = buildRoutePath(nextRoute, null);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    setWatchVideoId(null);
    setVisibleCount(PAGE_BATCH_SIZE);
    if (nextRoute === 'shorts') {
      setActiveGroup('formats');
      setActiveCategory('shorts');
    } else if (nextRoute === 'live') {
      setActiveGroup('formats');
      setActiveCategory('live');
    } else {
      setActiveGroup('all');
      setActiveCategory('all');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openVideo = useCallback((videoId: string) => {
    const nextPath = buildRoutePath(route, videoId);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setWatchVideoId(videoId);
    setHistory(recordWatchHistory(videoId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [route]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileSidebarOpen((v) => !v);
    } else {
      setSidebarCollapsed((prev) => {
        const next = !prev;
        setStoredSidebarCollapsed(next);
        return next;
      });
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsStandalone(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setInstallModalOpen(true);
  };

  const handleToggleWatchLater = useCallback((id: string) => {
    setWatchLaterIds(toggleWatchLaterId(id));
  }, []);

  const watchLaterSet = useMemo(() => new Set(watchLaterIds), [watchLaterIds]);

  // Pre-index video lookup and numeric timestamps once so filtering/sorting 2,300+ items stays instant
  const { videoMap, publishedMsMap } = useMemo(() => {
    const vm = new Map<string, DiceTubeVideo>();
    const pm = new Map<string, number>();
    for (const v of videos) {
      vm.set(v.id, v);
      const ts = Date.parse(v.publishedAt);
      pm.set(v.id, Number.isNaN(ts) ? 0 : ts);
    }
    return { videoMap: vm, publishedMsMap: pm };
  }, [videos]);

  const filteredVideos = useMemo(() => {
    let base: DiceTubeVideo[] = [];
    if (route === 'history') {
      base = history.map((h) => videoMap.get(h.id)).filter(Boolean) as DiceTubeVideo[];
    } else if (route === 'watch-later') {
      base = watchLaterIds.map((id) => videoMap.get(id)).filter(Boolean) as DiceTubeVideo[];
    } else if (route === 'liked') {
      base = likedIds.map((id) => videoMap.get(id)).filter(Boolean) as DiceTubeVideo[];
    } else if (route === 'videos') {
      base = videos.filter((v) => v.type === 'video');
    } else if (route === 'shorts') {
      base = videos.filter((v) => v.type === 'short');
    } else if (route === 'live') {
      base = videos.filter((v) => v.type === 'live');
    } else {
      base = videos;
    }

    if (route === 'home' || route === 'videos') {
      if (activeCategory === 'shorts') {
        base = videos.filter((v) => v.type === 'short');
      } else if (activeCategory === 'live') {
        base = videos.filter((v) => v.type === 'live');
      } else if (activeCategory !== 'all') {
        base = base.filter((v) => v.type === 'video' && v.category === activeCategory);
      }
    }

    if (deferredAppliedSearch.trim()) {
      base = base.filter((v) => matchesVideoSearch(v, deferredAppliedSearch));
    }

    if (route === 'history' || route === 'watch-later' || route === 'liked') {
      return base;
    }

    const sorted = [...base];
    if (sortOrder === 'oldest') {
      sorted.sort((a, b) => (publishedMsMap.get(a.id) ?? 0) - (publishedMsMap.get(b.id) ?? 0));
    } else if (sortOrder === 'popular') {
      sorted.sort((a, b) => b.viewCount - a.viewCount);
    } else {
      sorted.sort((a, b) => (publishedMsMap.get(b.id) ?? 0) - (publishedMsMap.get(a.id) ?? 0));
    }
    return sorted;
  }, [
    videos,
    videoMap,
    publishedMsMap,
    route,
    history,
    watchLaterIds,
    likedIds,
    activeCategory,
    deferredAppliedSearch,
    sortOrder,
  ]);

  const partitionedAll = useMemo(() => partitionMediaByType(videos), [videos]);

  const effectiveStats = useMemo<DiceTubeChannelStats>(
    () => ({
      total: videos.length,
      videos: partitionedAll.videos.length,
      shorts: partitionedAll.shorts.length,
      lives: partitionedAll.live.length,
      oldestYear: stats.oldestYear ?? null,
    }),
    [videos.length, partitionedAll, stats.oldestYear]
  );

  const showHomeShelves =
    route === 'home' && !deferredAppliedSearch.trim() && activeCategory === 'all';

  const latestVideosShelf = useMemo(
    () => (showHomeShelves ? partitionedAll.videos.slice(0, 8) : []),
    [partitionedAll.videos, showHomeShelves]
  );

  const shortsShelf = useMemo(
    () => (showHomeShelves ? partitionedAll.shorts.slice(0, 12) : []),
    [partitionedAll.shorts, showHomeShelves]
  );

  const liveShelf = useMemo(
    () => (showHomeShelves ? partitionedAll.live.slice(0, 4) : []),
    [partitionedAll.live, showHomeShelves]
  );

  const categoryCounts = useMemo(() => computeCategoryCounts(videos), [videos]);

  const categoryShelves = useMemo(() => {
    if (!showHomeShelves) return [];
    return buildCategoryShelves(videos, {
      perShelfLimit: 4,
      excludeTypes: ['short', 'live'],
    });
  }, [videos, showHomeShelves]);

  const groupedCategoryShelves = useMemo(() => {
    if (!showHomeShelves || categoryShelves.length === 0) return [];
    return DICETUBE_CATEGORY_GROUPS.filter((g) => g.id !== 'formats')
      .map((g) => ({
        groupId: g.id,
        shelves: categoryShelves.filter((s) => s.groupId === g.id),
      }))
      .filter((entry) => entry.shelves.length > 0);
  }, [showHomeShelves, categoryShelves]);

  const handleSelectGroup = useCallback((group: DiceTubeCategoryGroupId) => {
    setActiveGroup(group);
    setVisibleCount(PAGE_BATCH_SIZE);
    setActiveCategory((prev) => {
      if (group === 'all' || prev === 'all') return prev;
      return getCategoryGroupForKey(prev) === group ? prev : 'all';
    });
  }, []);

  const handleJumpToCategory = useCallback(
    (cat: DiceTubeCategoryKey) => {
      if (cat === 'shorts') {
        navigateRoute('shorts');
        return;
      }
      if (cat === 'live') {
        navigateRoute('live');
        return;
      }
      const group = getCategoryGroupForKey(cat);
      setActiveGroup(group);
      setActiveCategory(cat);
      setVisibleCount(PAGE_BATCH_SIZE);
      if (categoryBarRef.current) {
        const y =
          categoryBarRef.current.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    },
    [navigateRoute]
  );

  const archiveShelfPool = useMemo(() => {
    if (!showHomeShelves) return filteredVideos;
    return filteredVideos.filter((v) => v.type === 'video');
  }, [filteredVideos, showHomeShelves]);

  const visibleList = useMemo(
    () => (showHomeShelves ? archiveShelfPool : filteredVideos).slice(0, visibleCount),
    [showHomeShelves, archiveShelfPool, filteredVideos, visibleCount]
  );

  const {
    videos: videosVisible,
    live: liveVisible,
    shorts: shortsVisible,
  } = useMemo(() => {
    if (showHomeShelves) {
      return {
        videos: visibleList.filter((v) => v.type === 'video'),
        live: [],
        shorts: [],
      };
    }
    return partitionMediaByType(visibleList);
  }, [visibleList, showHomeShelves]);

  const filteredTypeCounts = useMemo(() => {
    const parts = partitionMediaByType(filteredVideos);
    return {
      videos: parts.videos.length,
      live: parts.live.length,
      shorts: parts.shorts.length,
    };
  }, [filteredVideos]);

  const totalLoadTarget = showHomeShelves ? archiveShelfPool.length : filteredVideos.length;

  // IntersectionObserver infinite pagination (48 items per batch)
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleCount >= totalLoadTarget) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => prev + PAGE_BATCH_SIZE);
        }
      },
      { rootMargin: '400px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visibleCount, totalLoadTarget]);

  const emptyMessage =
    route === 'history'
      ? copy.emptyHistory
      : route === 'watch-later'
        ? copy.emptyWatchLater
        : route === 'liked'
          ? copy.emptyLiked
          : copy.noVideos;

  return (
    <MotionConfig reducedMotion="user">
    <div
      className={`relative min-h-screen flex flex-col font-['Plus_Jakarta_Sans','Noto_Sans_Thai',sans-serif] transition-colors duration-300 ${
        isDark
          ? 'bg-[#0F0E15] text-[#F4F3F8]'
          : 'bg-[#FAF9FC] text-[#22212A]'
      }`}
    >
      <IntroSplash isDark={isDark} />
      <FloatingDiceBackground />

      <div className="relative z-10 flex flex-col min-h-screen">
        <DiceTubeTopBar
          copy={copy}
          lang={lang}
          isDark={isDark}
          isSyncing={isSyncing}
          searchQuery={searchInput}
          videos={videos}
          onToggleSidebar={handleToggleSidebar}
          onGoHome={() => {
            setSearchInput('');
            setAppliedSearch('');
            navigateRoute('home');
          }}
          onSearchChange={(q) => {
            setSearchInput(q);
            if (!q.trim()) setAppliedSearch('');
          }}
          onSubmitSearch={(q) => {
            setAppliedSearch(q);
            setVisibleCount(PAGE_BATCH_SIZE);
            if (watchVideoId) {
              setWatchVideoId(null);
              window.history.pushState({}, '', buildRoutePath(route, null));
            }
          }}
          onSelectVideo={openVideo}
          onRefresh={() => void loadChannelData(true)}
          onLangChange={(next) => {
            setLang(next);
            setStoredLang(next);
          }}
          onToggleTheme={() => {
            setTheme((prev) => {
              const next = prev === 'dark' ? 'light' : 'dark';
              setStoredTheme(next);
              return next;
            });
          }}
        />

        <div className="flex flex-1 min-h-0">
          <DiceTubeSidebar
            copy={copy}
            activeRoute={route}
            collapsed={sidebarCollapsed}
            mobileOpen={mobileSidebarOpen}
            stats={effectiveStats}
            historyCount={history.length}
            watchLaterCount={watchLaterIds.length}
            likedCount={likedIds.length}
            showInstallButton={!isStandalone}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onNavigateRoute={navigateRoute}
            onClearHistory={() => {
              if (window.confirm(copy.clearHistoryConfirm)) {
                setHistory(clearWatchHistory());
              }
            }}
            onInstallClick={() => void handleInstallClick()}
            onBackMainSite={() => onNavigateMainSite('/')}
          />

          <main className="flex-1 min-w-0 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-[max(5.5rem,calc(4.5rem+env(safe-area-inset-bottom)))] lg:pb-10 space-y-6">
            <DiceTubeErrorBoundary onRetry={() => void loadChannelData(false)}>
            {watchVideoId && !activeVideo && isLoading ? (
              <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#6D4AFF] dark:text-[#B9A7FF]">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm font-medium">{copy.syncing}</p>
              </div>
            ) : watchVideoId && activeVideo ? (
              <DiceTubeWatchView
                video={activeVideo}
                allVideos={videos}
                copy={copy}
                lang={lang}
                isLiked={likedIds.includes(activeVideo.id)}
                isDisliked={dislikedIds.includes(activeVideo.id)}
                isSaved={watchLaterIds.includes(activeVideo.id)}
                onBack={() => navigateRoute(route)}
                onSelectVideo={openVideo}
                onToggleLike={(id) => {
                  const next = toggleLikeVideo(id);
                  setLikedIds(next.liked);
                  setDislikedIds(next.disliked);
                }}
                onToggleDislike={(id) => {
                  const next = toggleDislikeVideo(id);
                  setLikedIds(next.liked);
                  setDislikedIds(next.disliked);
                }}
                onToggleSave={(id) => setWatchLaterIds(toggleWatchLaterId(id))}
              />
            ) : route === 'terms' ? (
              <DiceTubeTermsView copy={copy} />
            ) : (
              <>
                {!appliedSearch.trim() &&
                  (route === 'home' || route === 'videos' || route === 'shorts' || route === 'live') && (
                    <DiceTubeChannelHeader
                      copy={copy}
                      channel={channel}
                      stats={effectiveStats}
                      activeRoute={route}
                      showInstallButton={!isStandalone}
                      onSelectRoute={navigateRoute}
                      onInstallClick={() => void handleInstallClick()}
                    />
                  )}

                {(route === 'home' || route === 'videos') && (
                  <div ref={categoryBarRef} className="scroll-mt-20">
                    <DiceTubeCategoryBar
                      copy={copy}
                      lang={lang}
                      activeGroup={activeGroup}
                      activeCategory={activeCategory}
                      categoryCounts={categoryCounts}
                      sortOrder={sortOrder}
                      onSelectGroup={handleSelectGroup}
                      onSelectCategory={(cat) => {
                        if (cat === 'shorts') {
                          navigateRoute('shorts');
                          return;
                        }
                        if (cat === 'live') {
                          navigateRoute('live');
                          return;
                        }
                        setActiveCategory(cat);
                        if (cat !== 'all') {
                          setActiveGroup(getCategoryGroupForKey(cat));
                        }
                        setVisibleCount(PAGE_BATCH_SIZE);
                      }}
                      onSortChange={setSortOrder}
                    />
                  </div>
                )}

                {(route === 'shorts' || route === 'live') && (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#22212A] dark:text-white">
                      {route === 'shorts' ? (
                        <Flame className="w-4.5 h-4.5 text-[#FF0033]" />
                      ) : (
                        <Radio className="w-4.5 h-4.5 text-[#FF0033]" />
                      )}
                      <span>{route === 'shorts' ? copy.shorts : copy.live}</span>
                      <span className="font-mono tabular-nums text-xs font-medium text-[#6F6156] dark:text-[#D5C9FF]/70">
                        · {filteredVideos.length.toLocaleString()}
                      </span>
                    </div>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as DiceTubeSortOrder)}
                      aria-label="Sort videos"
                      className="h-9 px-3.5 rounded-full text-xs font-semibold bg-white/58 dark:bg-white/[0.07] backdrop-blur-xl border border-white/75 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 cursor-pointer"
                    >
                      <option value="newest">{copy.sortNewest}</option>
                      <option value="oldest">{copy.sortOldest}</option>
                      <option value="popular">{copy.sortPopular}</option>
                    </select>
                  </div>
                )}

                {appliedSearch.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#ECE9F4]">
                      ผลการค้นหา “{appliedSearch}” ({filteredVideos.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setAppliedSearch('');
                      }}
                      className="text-xs font-bold text-[#FF0033] hover:underline cursor-pointer"
                    >
                      ล้างคำค้นหา
                    </button>
                  </div>
                )}

                {isLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#6D4AFF] dark:text-[#B9A7FF]">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <p className="text-sm font-medium">{copy.syncing}</p>
                  </div>
                ) : fetchError && videos.length === 0 ? (
                  <div className="rounded-3xl bg-[#FFFBF4]/72 dark:bg-[#15131E]/78 border border-[#DFC9BE]/70 dark:border-[#B9A7FF]/16 p-10 text-center space-y-3">
                    <p className="text-sm font-semibold text-rose-500">{fetchError}</p>
                    <button
                      type="button"
                      onClick={() => void loadChannelData(true)}
                      className="px-5 py-2 rounded-full bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
                    >
                      {copy.refresh}
                    </button>
                  </div>
                ) : filteredVideos.length === 0 ? (
                  <div className="rounded-3xl bg-[#FFFBF4]/70 dark:bg-[#15131E]/74 border border-[#DFC9BE]/60 dark:border-[#B9A7FF]/14 p-12 text-center space-y-3">
                    <PlaySquare className="w-10 h-10 mx-auto text-[#B9A7FF]" />
                    <p className="text-sm font-semibold text-[#4930A8]/80 dark:text-[#D5C9FF]/80">
                      {emptyMessage}
                    </p>
                  </div>
                ) : (
                  <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${route}-${activeCategory}-${sortOrder}-${deferredAppliedSearch.trim() ? 'search' : 'browse'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-12"
                  >
                    {showHomeShelves ? (
                      <>
                        {/* Shelf 1: Latest Videos */}
                        {latestVideosShelf.length > 0 && (
                          <section className="space-y-4">
                            <div className="flex items-center justify-between gap-3 px-1">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF] shrink-0"
                                />
                                <Film className="w-4.5 h-4.5 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] truncate">
                                  {copy.videos}
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65 shrink-0">
                                  · {effectiveStats.videos.toLocaleString()}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigateRoute('videos')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] border border-[#E6E3EF]/80 dark:border-white/14 text-[#22212A] dark:text-[#F4F3F8] transition-colors shrink-0 cursor-pointer"
                              >
                                <span>{lang === 'th' ? 'ดูทั้งหมด' : 'View all'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {latestVideosShelf.map((video) => (
                                <DiceTubeVideoCard
                                  key={video.id}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  channelAvatar={channel.avatar}
                                  isSaved={watchLaterSet.has(video.id)}
                                  showCategoryTag
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}

                        {/* Shelf 2: YouTube Shorts */}
                        {shortsShelf.length > 0 && (
                          <section className="space-y-4 pt-8 border-t border-[#E6E3EF]/75 dark:border-white/10 [content-visibility:auto] [contain-intrinsic-size:auto_360px]">
                            <div className="flex items-center justify-between gap-3 px-1">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF] shrink-0"
                                />
                                <Flame className="w-4.5 h-4.5 text-[#6D4AFF] dark:text-[#C5B6FF] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] truncate">
                                  Shorts
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65 shrink-0">
                                  · {effectiveStats.shorts.toLocaleString()}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigateRoute('shorts')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] border border-[#E6E3EF]/80 dark:border-white/14 text-[#22212A] dark:text-[#F4F3F8] transition-colors shrink-0 cursor-pointer"
                              >
                                <span>{lang === 'th' ? 'ดูทั้งหมด' : 'View all'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex overflow-x-auto gap-3 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-6 lg:overflow-visible">
                              {shortsShelf.slice(0, 6).map((video) => (
                                <div key={video.id} className="w-[44vw] sm:w-[28vw] lg:w-auto shrink-0 snap-start">
                                  <DiceTubeVideoCard
                                    video={video}
                                    copy={copy}
                                    lang={lang}
                                    compactShort
                                    isSaved={watchLaterSet.has(video.id)}
                                    onSelect={openVideo}
                                    onToggleWatchLater={handleToggleWatchLater}
                                  />
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                        {/* Shelf 3: Live & Past Streams */}
                        {liveShelf.length > 0 && (
                          <section className="space-y-4 pt-8 border-t border-[#E6E3EF]/75 dark:border-white/10 [content-visibility:auto] [contain-intrinsic-size:auto_320px]">
                            <div className="flex items-center justify-between gap-3 px-1">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#B81D2E] dark:bg-[#F16575] shrink-0"
                                />
                                <Radio className="w-4.5 h-4.5 text-[#B81D2E] dark:text-[#F58C98] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] truncate">
                                  {copy.live}
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65 shrink-0">
                                  · {effectiveStats.lives.toLocaleString()}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigateRoute('live')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] border border-[#E6E3EF]/80 dark:border-white/14 text-[#22212A] dark:text-[#F4F3F8] transition-colors shrink-0 cursor-pointer"
                              >
                                <span>{lang === 'th' ? 'ดูทั้งหมด' : 'View all'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {liveShelf.map((video) => (
                                <DiceTubeVideoCard
                                  key={video.id}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  channelAvatar={channel.avatar}
                                  isSaved={watchLaterSet.has(video.id)}
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}

                        {/* Clearly Separated Category Shelves grouped by theme */}
                        {groupedCategoryShelves.map(({ groupId, shelves }) => (
                          <div
                            key={groupId}
                            className="space-y-8 pt-8 border-t border-[#E6E3EF]/85 dark:border-white/12 [content-visibility:auto] [contain-intrinsic-size:auto_720px]"
                          >
                            <div className="px-1 space-y-1">
                              <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
                                {groupId === 'music' ? 'CATEGORY · MUSIC & STAGE' : 'CATEGORY · SHOWS & STORIES'}
                              </p>
                              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                {getGroupLabel(groupId, lang)}
                              </h2>
                              <p className="text-xs sm:text-sm text-[#6F6156] dark:text-[#D5C9FF]/70">
                                {getGroupDescription(groupId, lang)}
                              </p>
                            </div>

                            <div className="space-y-7">
                              {shelves.map((shelf) => (
                                <section
                                  key={shelf.key}
                                  className="rounded-[24px] p-4 sm:p-5 bg-white/48 dark:bg-[#101B16]/56 border border-white/75 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] space-y-4 [content-visibility:auto] [contain-intrinsic-size:auto_320px]"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#E6DAC9]/70 dark:border-white/10">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        aria-hidden="true"
                                        className={`w-1.5 h-5 rounded-full shrink-0 ${shelf.style.barClass}`}
                                      />
                                      <h3 className="text-sm sm:text-base font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] truncate">
                                        {copy.categories[shelf.key]}
                                      </h3>
                                      <span
                                        className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${shelf.style.textClass}`}
                                      >
                                        {shelf.totalCount.toLocaleString()}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleJumpToCategory(shelf.key)}
                                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${shelf.style.softBgClass} ${shelf.style.textClass} hover:opacity-85`}
                                    >
                                      <span>
                                        {lang === 'th' ? 'ดูหมวดนี้ทั้งหมด' : 'See category'}
                                      </span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {shelf.videos.map((video) => (
                                      <DiceTubeVideoCard
                                        key={`${shelf.key}-${video.id}`}
                                        video={video}
                                        copy={copy}
                                        lang={lang}
                                        channelAvatar={channel.avatar}
                                        isSaved={watchLaterSet.has(video.id)}
                                        onSelect={openVideo}
                                        onToggleWatchLater={handleToggleWatchLater}
                                      />
                                    ))}
                                  </div>
                                </section>
                              ))}
                            </div>
                          </div>
                        ))}

                        {/* Full chronological archive from Day 1 to Present */}
                        {archiveShelfPool.length > 0 && (
                          <section className="space-y-4 pt-8 border-t border-[#E6E3EF]/85 dark:border-white/12 [content-visibility:auto] [contain-intrinsic-size:auto_560px]">
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#4930A8] dark:bg-[#B9A7FF]"
                                />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                  {lang === 'th'
                                    ? 'คลังวิดีโอทั้งหมด (ไม่รวม Shorts และไลฟ์)'
                                    : 'Complete Video Archive (Excl. Shorts & Live)'}
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65">
                                  · {archiveShelfPool.length.toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {videosVisible.map((video) => (
                                <DiceTubeVideoCard
                                  key={`arch-${video.id}`}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  channelAvatar={channel.avatar}
                                  isSaved={watchLaterSet.has(video.id)}
                                  showCategoryTag
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}
                      </>
                    ) : (
                      <>
                        {activeCategory !== 'all' && !appliedSearch.trim() && (
                          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-2 border-b border-[#E6E3EF]/75 dark:border-white/10">
                            <div className="flex items-center gap-2.5">
                              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                {copy.categories[activeCategory]}
                              </h2>
                              <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/70">
                                · {filteredVideos.length.toLocaleString()}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCategory('all');
                                setActiveGroup('all');
                                setVisibleCount(PAGE_BATCH_SIZE);
                              }}
                              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
                            >
                              {lang === 'th' ? '← กลับไปดูทุกหมวดหมู่' : '← All categories'}
                            </button>
                          </div>
                        )}

                        {videosVisible.length > 0 && (
                          <section className="space-y-4">
                            {(route !== 'videos' ||
                              liveVisible.length > 0 ||
                              shortsVisible.length > 0) && (
                              <div className="flex items-center gap-2.5 px-1">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF] shrink-0"
                                />
                                <Film className="w-4.5 h-4.5 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                  {copy.videos}
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65">
                                  · {filteredTypeCounts.videos.toLocaleString()}
                                </span>
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {videosVisible.map((video) => (
                                <DiceTubeVideoCard
                                  key={video.id}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  channelAvatar={channel.avatar}
                                  isSaved={watchLaterSet.has(video.id)}
                                  showCategoryTag={activeCategory === 'all'}
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}

                        {liveVisible.length > 0 && (
                          <section
                            className={`space-y-4 ${
                              videosVisible.length > 0
                                ? 'pt-8 border-t border-[#E6E3EF]/75 dark:border-white/10'
                                : ''
                            }`}
                          >
                            {route !== 'live' && (
                              <div className="flex items-center gap-2.5 px-1">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#B81D2E] dark:bg-[#F16575] shrink-0"
                                />
                                <Radio className="w-4.5 h-4.5 text-[#B81D2E] dark:text-[#F58C98] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                  {copy.live}
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65">
                                  · {filteredTypeCounts.live.toLocaleString()}
                                </span>
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {liveVisible.map((video) => (
                                <DiceTubeVideoCard
                                  key={video.id}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  channelAvatar={channel.avatar}
                                  isSaved={watchLaterSet.has(video.id)}
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}

                        {shortsVisible.length > 0 && (
                          <section
                            className={`space-y-4 ${
                              videosVisible.length > 0 || liveVisible.length > 0
                                ? 'pt-8 border-t border-[#E6E3EF]/75 dark:border-white/10'
                                : ''
                            }`}
                          >
                            {route !== 'shorts' && (
                              <div className="flex items-center gap-2.5 px-1">
                                <span
                                  aria-hidden="true"
                                  className="w-1 h-5 rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF] shrink-0"
                                />
                                <Flame className="w-4.5 h-4.5 text-[#6D4AFF] dark:text-[#C5B6FF] shrink-0" />
                                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                                  Shorts
                                </h2>
                                <span className="font-mono tabular-nums text-xs text-[#6F6156] dark:text-[#D5C9FF]/65">
                                  · {filteredTypeCounts.shorts.toLocaleString()}
                                </span>
                              </div>
                            )}
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
                              {shortsVisible.map((video) => (
                                <DiceTubeVideoCard
                                  key={video.id}
                                  video={video}
                                  copy={copy}
                                  lang={lang}
                                  compactShort
                                  isSaved={watchLaterSet.has(video.id)}
                                  onSelect={openVideo}
                                  onToggleWatchLater={handleToggleWatchLater}
                                />
                              ))}
                            </div>
                          </section>
                        )}
                      </>
                    )}

                    {visibleCount < totalLoadTarget && (
                      <div ref={loadMoreRef} className="h-12 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-[#6D4AFF] dark:text-[#B9A7FF]" />
                      </div>
                    )}
                  </motion.div>
                  </AnimatePresence>
                )}
              </>
            )}
            </DiceTubeErrorBoundary>
          </main>
        </div>

        {/* YouTube-style Mobile Liquid Glass Bottom Navigation Bar */}
        {!watchVideoId && (
          <nav
            aria-label="Mobile quick sections"
            className="fixed bottom-3 inset-x-3 z-40 lg:hidden flex items-center justify-around rounded-full px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] bg-[#FFFBF4]/88 dark:bg-[#15131E]/88 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#B9A7FF]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_28px_-12px_rgba(73,48,168,0.28)] dark:shadow-[inset_0_1px_0_rgba(247,241,231,0.1),0_12px_28px_-12px_rgba(0,0,0,0.62)]"
          >
            {([
              { key: 'home', label: copy.home, icon: Home },
              { key: 'videos', label: copy.videos, icon: Film },
              { key: 'shorts', label: copy.shorts, icon: Flame },
              { key: 'live', label: copy.live, icon: Radio },
            ] as const).map(({ key, label, icon: Icon }) => {
              const active = route === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateRoute(key)}
                  className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-full text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6D4AFF] dark:bg-[#B9A7FF] text-white dark:text-[#14121C]'
                      : 'text-[#5C4E44] dark:text-[#ECE9F4]/80'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <InstallAppModal
        open={installModalOpen}
        copy={copy}
        onClose={() => setInstallModalOpen(false)}
      />

      <NewVideosToast
        count={newVideosAlert.count}
        latestVideo={newVideosAlert.latest}
        copy={copy}
        onWatchNow={() => {
          const targetId = newVideosAlert.latest?.id;
          setNewVideosAlert({ count: 0 });
          if (targetId) openVideo(targetId);
          else navigateRoute('home');
        }}
        onDismiss={() => setNewVideosAlert({ count: 0 })}
      />

      <OfflineIndicator isOnline={isOnline} label={copy.offlineBanner} />
    </div>
    </MotionConfig>
  );
}
