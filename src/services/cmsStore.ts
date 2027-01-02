import { artistMembers, defaultDiceCategoryBlocks, officialArtistFacts } from '../data/artists';
import {
  diceChartEntries,
  diceLiveCounters,
} from '../data/extensions';
import { defaultFaqs } from '../data/faqs';
import { defaultFanbases } from '../data/fanbases';
import { galleryAlbums, galleryItems } from '../data/gallery';
import { megaMenuColumns, megaMenuSpotlights, navMenuItems } from '../data/navigation';
import { newsItems } from '../data/news';
import { scheduleEvents } from '../data/schedules';
import {
  defaultChangelogEntries,
  defaultDicePicks,
  defaultHeroBanners,
  defaultNotificationCenterConfig,
  defaultPrizeGuideConfig,
  defaultSystemNotices,
  defaultTodayUpdates,
  homepageSections,
  siteSettings,
} from '../data/siteSettings';
import { workCategoryBlocks, workItems } from '../data/works';
import {
  isPocketBaseAdminAuthenticated,
  isPocketBaseEnvConfigured,
} from '../lib/pocketbaseClient';
import {
  fetchCmsSnapshotFromPocketBase,
  syncCmsKeysToPocketBase,
} from '../lib/pocketbaseCms';
import { shouldAcceptServerSnapshot } from '../utils/cmsSyncLogic';
import {
  ArtistMember,
  ChangelogEntry,
  CmsTranslationsMap,
  DiceCategoryBlock,
  DiceChartEntry,
  DiceLiveCounterItem,
  DiceRollPick,
  FanbaseEntry,
  FaqItem,
  GalleryAlbum,
  GalleryItem,
  GalleryMediaAsset,
  HeroBannerItem,
  HomepageSectionConfig,
  LOCKED_COPYRIGHT,
  MegaMenuColumn,
  MegaMenuSpotlight,
  NavMenuItem,
  NewsItem,
  NotificationCenterConfig,
  PrizeGuideConfig,
  ScheduleEvent,
  SiteSettings,
  SystemNoticeItem,
  TodayUpdateItem,
  WorkCategoryBlock,
  WorkItem,
} from '../types/cms';

const KEYS = {
  banners: 'pfd_hero_banners_v1',
  todayUpdates: 'pfd_today_updates_v2',
  dicePicks: 'pfd_dice_picks_v3',
  news: 'pfd_news_v2',
  schedules: 'pfd_schedules_v2',
  communitySchedules: 'pfd_community_schedules_v1',
  works: 'pfd_works_v3',
  workCategoryBlocks: 'pfd_work_blocks_v2',
  galleryItems: 'pfd_gallery_items_v2',
  fanGalleryItems: 'pfd_fan_gallery_v1',
  galleryAlbums: 'pfd_gallery_albums_v1',
  artists: 'pfd_artists_v3',
  artistFacts: 'pfd_artist_facts_v3',
  diceCategoryBlocks: 'pfd_dice_blocks_v1',
  charts: 'pfd_ext_charts_v1',
  liveCounters: 'pfd_ext_live_counters_v1',
  menus: 'pfd_nav_menus_v6',
  megaColumns: 'pfd_mega_columns_v1',
  spotlights: 'pfd_mega_spotlights_v2',
  fanbases: 'pfd_fanbases_v1',
  siteSettings: 'pfd_site_settings_v3',
  homepageSections: 'pfd_homepage_sections_v2',
  prizeGuide: 'pfd_prize_guide_v1',
  faqs: 'pfd_faqs_v1',
  systemNotices: 'pfd_system_notices_v1',
  changelogEntries: 'pfd_changelog_v1',
  notificationCenter: 'pfd_notification_center_v1',
  cmsTranslations: 'pfd_cms_translations_v1',
} as const;

let realtimeSseConnected = false;

export type LogicalCmsKey = keyof typeof KEYS;

const LOCAL_META_KEY = 'pfd_cms_local_meta_v1';
const ENGAGEMENT_OVERLAY_KEY = 'pfd_engagement_metrics_v1';
const LIKED_LOCAL_KEY = 'pfd_liked_items_v1';
const LIVE_DRAFT_STORAGE_KEY = 'pfd_cms_live_drafts_v1';
const PENDING_SYNC_KEYS_STORAGE_KEY = 'pfd_cms_pending_sync_v1';
const UNIFIED_BRAND_IMAGE = '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';
const LEGACY_BANNER_LOGO_BK = '/assets/aistudio/WEBSITEBK-Photoroom_f41ea50a.png';
const LEGACY_BANNER_LOGO_WT = '/assets/aistudio/WEBSITEWT-Photoroom_3e750556.png';
const NON_THAI_LANGS = new Set(['en', 'zh', 'ja', 'ko', 'id', 'vi', 'ms']);

const STORAGE_KEY_TO_LOGICAL = Object.fromEntries(
  (Object.entries(KEYS) as [LogicalCmsKey, string][]).map(([logical, storage]) => [
    storage,
    logical,
  ])
) as Record<string, LogicalCmsKey>;

function isLegacyLocalImageAsset(raw: string): boolean {
  const clean = raw.trim().split('?')[0].split('#')[0];
  if (!clean || clean === UNIFIED_BRAND_IMAGE) return false;
  if (clean === LEGACY_BANNER_LOGO_BK || clean === LEGACY_BANNER_LOGO_WT) return true;
  if (clean.startsWith('/src/assets/images/')) return true;
  return false;
}

function normalizeCmsMediaValue<T>(val: T): T {
  if (typeof val === 'string') {
    return (isLegacyLocalImageAsset(val) ? UNIFIED_BRAND_IMAGE : val) as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((item) => normalizeCmsMediaValue(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k === 'thumbnailUrl' && typeof v === 'string' && /^https?:\/\//i.test(v)) {
        out[k] = v;
      } else {
        out[k] = normalizeCmsMediaValue(v);
      }
    }
    return out as T;
  }
  return val;
}

let adminPreviewRuntimeEnabled = false;
let skipLiveDraftOverlay = false;
let liveDraftCache: Partial<Record<LogicalCmsKey, unknown>> | null = null;
let liveDraftChannel: BroadcastChannel | null = null;

function isAdminPreviewRuntime(): boolean {
  if (typeof window === 'undefined' || skipLiveDraftOverlay) return false;
  if (adminPreviewRuntimeEnabled || isAdminRouteActive()) return true;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('adminPreview') === '1' || sp.get('liveEdit') === '1') {
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
}

function readLiveDraftMap(): Partial<Record<LogicalCmsKey, unknown>> {
  if (liveDraftCache !== null) return liveDraftCache;
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(LIVE_DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        liveDraftCache = parsed as Partial<Record<LogicalCmsKey, unknown>>;
        return liveDraftCache;
      }
    }
  } catch {
    // Ignore
  }
  liveDraftCache = {};
  return liveDraftCache;
}

function persistLiveDraftMap(next: Partial<Record<LogicalCmsKey, unknown>>) {
  liveDraftCache = next;
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(next).length === 0) {
      window.sessionStorage.removeItem(LIVE_DRAFT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(LIVE_DRAFT_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore
  }
}

function getLiveBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (liveDraftChannel) return liveDraftChannel;
  try {
    liveDraftChannel = new BroadcastChannel('pfd-cms-live-preview');
    liveDraftChannel.addEventListener('message', (event: MessageEvent) => {
      const msg = event.data as
        | { type: 'sync-drafts'; drafts?: Partial<Record<LogicalCmsKey, unknown>> }
        | { type: 'committed' }
        | undefined;
      if (!msg) return;
      if (msg.type === 'sync-drafts' && msg.drafts && typeof msg.drafts === 'object') {
        persistLiveDraftMap(msg.drafts);
        invalidateTranslationsCache();
        window.dispatchEvent(new Event('pfd-cms-updated'));
      } else if (msg.type === 'committed') {
        invalidateTranslationsCache();
        window.dispatchEvent(new Event('pfd-cms-updated'));
        void cmsStore.hydrateFromServer({ force: true });
      }
    });
  } catch {
    liveDraftChannel = null;
  }
  return liveDraftChannel;
}

if (typeof window !== 'undefined') {
  getLiveBroadcastChannel();
  window.addEventListener('storage', (event: StorageEvent) => {
    if (!event.key) return;
    if (event.key === KEYS.cmsTranslations) {
      invalidateTranslationsCache();
    }
    if (event.key in STORAGE_KEY_TO_LOGICAL || event.key === LOCAL_META_KEY) {
      window.dispatchEvent(new Event('pfd-cms-updated'));
    }
  });
}

function isThaiLanguageActive(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const paramLang = new URLSearchParams(window.location.search).get('lang');
    if (paramLang) return !NON_THAI_LANGS.has(paramLang);
    const savedLang = window.localStorage.getItem('pfd_lang');
    if (savedLang) return !NON_THAI_LANGS.has(savedLang);
  } catch {
    // Default to Thai
  }
  return true;
}

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname || '/';
  return p === '/admin' || p.startsWith('/admin/');
}

const LEGACY_DEFAULT_GALLERY_IDS = new Set(['gal-1', 'gal-2', 'gal-3', 'gal-4', 'gal-5', 'gal-6']);

function normalizeDicetubeUrl(url: string | undefined): string {
  const raw = typeof url === 'string' ? url.trim() : '';
  if (!raw) return '';
  if (/^https?:\/\/dicetube\.prizefordice\.com\/?$/i.test(raw)) return '/dicetube';
  if (/^https?:\/\/dicetube\.prizefordice\.com(\/.*)$/i.test(raw)) {
    const suffix = raw.replace(/^https?:\/\/dicetube\.prizefordice\.com/i, '');
    return suffix.startsWith('/dicetube') ? suffix : `/dicetube${suffix}`;
  }
  return raw;
}

function isLegacyBlogUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  return (
    /^https?:\/\/blog\.prizefordice\.com(?:[/?#]|$)/i.test(trimmed) ||
    trimmed === '/blog' ||
    trimmed.startsWith('/blog/') ||
    trimmed.startsWith('/blog?') ||
    trimmed === '/news' ||
    trimmed.startsWith('/news/')
  );
}

function isLegacyDocumentaryUrl(raw?: string): boolean {
  if (!raw) return false;
  return /documentary\.prizefordice\.com/i.test(raw.trim());
}

const DELETED_FAN_GALLERY_IDS_KEY = 'pfd_deleted_fan_gallery_ids_v1';

function readDeletedFanGalleryIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(DELETED_FAN_GALLERY_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0));
    }
  } catch {
    // Ignore
  }
  return new Set();
}

function markFanGalleryDeleted(id: string) {
  if (!id || typeof window === 'undefined') return;
  try {
    const set = readDeletedFanGalleryIds();
    set.add(id);
    const trimmed = Array.from(set).slice(-200);
    window.localStorage.setItem(DELETED_FAN_GALLERY_IDS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore
  }
}

function unmarkFanGalleryDeleted(id: string) {
  if (!id || typeof window === 'undefined') return;
  try {
    const set = readDeletedFanGalleryIds();
    if (!set.delete(id)) return;
    window.localStorage.setItem(DELETED_FAN_GALLERY_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore
  }
}

function normalizeTopMenus(rawMenus: NavMenuItem[]): NavMenuItem[] {
  if (!Array.isArray(rawMenus)) return [];
  return [...rawMenus]
    .filter(
      (m): m is NavMenuItem =>
        Boolean(
          m &&
            typeof m === 'object' &&
            m.id &&
            m.id !== 'nav-blog' &&
            !isLegacyBlogUrl(m.href)
        )
    )
    .map((m, idx) => ({
      ...m,
      href: normalizeDicetubeUrl(m.href) || m.href,
      order: typeof m.order === 'number' && Number.isFinite(m.order) ? m.order : idx + 1,
      isVisible: m.isVisible !== false,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

interface EngagementMetricEntry {
  likesCount: number;
  viewsCount: number;
  sharesCount?: number;
  commentsCount?: number;
}

interface EngagementMetricsStore {
  todayUpdates: Record<string, EngagementMetricEntry>;
  news: Record<string, EngagementMetricEntry>;
  gallery: Record<string, EngagementMetricEntry>;
}

function readEngagementOverlay(): EngagementMetricsStore {
  try {
    const raw = window.localStorage.getItem(ENGAGEMENT_OVERLAY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EngagementMetricsStore>;
      return {
        todayUpdates:
          parsed.todayUpdates && typeof parsed.todayUpdates === 'object' ? parsed.todayUpdates : {},
        news: parsed.news && typeof parsed.news === 'object' ? parsed.news : {},
        gallery: parsed.gallery && typeof parsed.gallery === 'object' ? parsed.gallery : {},
      };
    }
  } catch {
    // Ignore
  }
  return { todayUpdates: {}, news: {}, gallery: {} };
}

function writeEngagementOverlay(next: EngagementMetricsStore) {
  try {
    window.localStorage.setItem(ENGAGEMENT_OVERLAY_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

export function resolveGalleryMediaKind(item: GalleryItem): 'image' | 'video' {
  if (item.mediaKind === 'video' || item.albumId === 'alb-video') return 'video';
  if (item.image) {
    const cleaned = item.image.trim().toLowerCase().split('?')[0].split('#')[0];
    if (
      cleaned.startsWith('data:video/') ||
      cleaned.endsWith('.mp4') ||
      cleaned.endsWith('.webm') ||
      cleaned.endsWith('.mov') ||
      cleaned.endsWith('.m4v')
    ) {
      return 'video';
    }
  }
  return 'image';
}

export function resolveGalleryMediaAssets(item: GalleryItem): GalleryMediaAsset[] {
  if (Array.isArray(item.mediaItems) && item.mediaItems.length > 0) {
    const cleaned = item.mediaItems
      .filter((m) => m && typeof m.url === 'string' && m.url.trim().length > 0)
      .map((m) => {
        const lower = m.url.trim().toLowerCase().split('?')[0].split('#')[0];
        const isVid =
          m.mediaKind === 'video' ||
          lower.startsWith('data:video/') ||
          lower.endsWith('.mp4') ||
          lower.endsWith('.webm') ||
          lower.endsWith('.mov') ||
          lower.endsWith('.m4v');
        return {
          url: m.url,
          mediaKind: (isVid ? 'video' : 'image') as 'image' | 'video',
        };
      });
    if (cleaned.length > 0) return cleaned;
  }
  if (item.image && item.image.trim()) {
    return [{ url: item.image, mediaKind: resolveGalleryMediaKind(item) }];
  }
  return [];
}

export interface CmsSyncErrorInfo {
  status: number;
  code: string;
  message: string;
  keys: LogicalCmsKey[];
  timestamp: number;
}

let adminAuthToken: string | null = null;
const pendingSyncKeys = new Set<LogicalCmsKey>();
let lastSyncError: CmsSyncErrorInfo | null = null;
let syncTimer: number | null = null;

function hydratePendingSyncKeysFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PENDING_SYNC_KEYS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item in KEYS) {
          pendingSyncKeys.add(item as LogicalCmsKey);
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistPendingSyncKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    if (pendingSyncKeys.size === 0) {
      window.localStorage.removeItem(PENDING_SYNC_KEYS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        PENDING_SYNC_KEYS_STORAGE_KEY,
        JSON.stringify(Array.from(pendingSyncKeys))
      );
    }
  } catch {
    // Ignore storage errors
  }
}

function addPendingSyncKeys(keys: LogicalCmsKey[]): void {
  for (const k of keys) pendingSyncKeys.add(k);
  persistPendingSyncKeys();
}

function removePendingSyncKeys(keys: LogicalCmsKey[]): void {
  for (const k of keys) pendingSyncKeys.delete(k);
  persistPendingSyncKeys();
}

hydratePendingSyncKeysFromStorage();
let cachedCmsTranslations: CmsTranslationsMap | null = null;
let translationsSyncedThisSession = false;

function invalidateTranslationsCache() {
  cachedCmsTranslations = null;
}

function readLocalMeta(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(LOCAL_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, number>;
      }
    }
  } catch {
    // Ignore
  }
  return {};
}

function writeLocalMeta(meta: Record<string, number>) {
  try {
    window.localStorage.setItem(LOCAL_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore
  }
}

async function pushKeysToServer(keysToPush: LogicalCmsKey[]): Promise<boolean> {
  if (keysToPush.length === 0) return true;
  if (!adminAuthToken) {
    lastSyncError = {
      status: 401,
      code: 'AUTH_REQUIRED',
      message: 'เซสชันแอดมินหมดอายุหรือยังไม่ได้เข้าสู่ระบบ — กรุณาเข้าสู่ระบบใหม่อีกครั้งก่อนกดบันทึก',
      keys: [...keysToPush],
      timestamp: Date.now(),
    };
    addPendingSyncKeys(keysToPush);
    window.dispatchEvent(new CustomEvent('pfd-cms-sync-error', { detail: lastSyncError }));
    return false;
  }

  const payload: Record<string, unknown> = {};
  const meta: Record<string, number> = {};
  const localMeta = readLocalMeta();

  for (const logicalKey of keysToPush) {
    if (logicalKey in latestWrittenValues && latestWrittenValues[logicalKey] !== undefined) {
      payload[logicalKey] = latestWrittenValues[logicalKey];
      meta[logicalKey] = localMeta[logicalKey] || Date.now();
      continue;
    }
    const storageKey = KEYS[logicalKey];
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) continue;
      payload[logicalKey] = JSON.parse(raw);
      meta[logicalKey] = localMeta[logicalKey] || Date.now();
    } catch {
      // Skip corrupted key
    }
  }

  if (Object.keys(payload).length === 0) return true;
  payload._meta = meta;

  let pbSynced = false;
  if (isPocketBaseEnvConfigured() && isPocketBaseAdminAuthenticated()) {
    try {
      pbSynced = await syncCmsKeysToPocketBase(keysToPush, payload, meta);
    } catch {
      pbSynced = false;
    }
  }

  let backendSynced = false;
  let errorStatus = 0;
  let errorCode = 'SYNC_FAILED';
  let errorMessage = 'ไม่สามารถบันทึกข้อมูลขึ้นเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่อ';
  let serverResultMeta: Record<string, number> = {};
  try {
    const res = await fetch('/backend/admin/cms', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminAuthToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      backendSynced = true;
      const serverResult = (await res.json().catch(() => null)) as {
        _updatedAt?: number;
        _meta?: Record<string, number>;
      } | null;
      if (typeof serverResult?._updatedAt === 'number' && serverResult._updatedAt > 0) {
        writeSavedServerUpdatedAt(serverResult._updatedAt);
      }
      if (serverResult?._meta && typeof serverResult._meta === 'object') {
        serverResultMeta = serverResult._meta;
        const latestLocalMeta = readLocalMeta();
        const mergedMeta = { ...latestLocalMeta };
        for (const [k, v] of Object.entries(serverResult._meta)) {
          if (typeof v === 'number' && Number.isFinite(v) && v >= (latestLocalMeta[k] || 0)) {
            mergedMeta[k] = v;
          }
        }
        writeLocalMeta(mergedMeta);
      }
    } else {
      errorStatus = res.status;
      const errBody = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;
      errorCode = errBody?.error || `HTTP_${res.status}`;
      if (res.status === 401) {
        errorMessage = 'เซสชันแอดมินหมดอายุ — กรุณาเข้าสู่ระบบใหม่อีกครั้ง (ข้อมูลยังเก็บไว้ในเครื่องชั่วคราว)';
      } else if (res.status === 403) {
        errorMessage =
          errBody?.message ||
          'บัญชีนี้ไม่มีสิทธิ์แก้ไขส่วนนี้ (สิทธิ์ Editor แก้ไขได้เฉพาะอัปเดต ตารางงาน และผลงาน)';
      } else if (errBody?.message) {
        errorMessage = errBody.message;
      }
    }
  } catch {
    backendSynced = false;
    errorStatus = 0;
    errorCode = 'NETWORK_ERROR';
    errorMessage = 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองบันทึกใหม่อีกครั้ง';
  }

  if (backendSynced || (pbSynced && errorStatus === 404)) {
    lastSyncError = null;
    const latestLocalMeta = readLocalMeta();
    const completedKeys: LogicalCmsKey[] = [];
    for (const k of keysToPush) {
      const pushedTs = Math.max(meta[k] || 0, serverResultMeta[k] || 0);
      if ((latestLocalMeta[k] || 0) <= pushedTs) {
        delete latestWrittenValues[k];
        completedKeys.push(k);
      }
    }
    if (completedKeys.length > 0) {
      removePendingSyncKeys(completedKeys);
    }
    getLiveBroadcastChannel()?.postMessage({ type: 'committed' });
    window.dispatchEvent(new Event('pfd-cms-sync-ok'));
    return true;
  }

  lastSyncError = {
    status: errorStatus,
    code: errorCode,
    message: errorMessage,
    keys: [...keysToPush],
    timestamp: Date.now(),
  };
  if (errorStatus === 403) {
    removePendingSyncKeys(keysToPush);
  } else {
    addPendingSyncKeys(keysToPush);
  }
  window.dispatchEvent(new CustomEvent('pfd-cms-sync-error', { detail: lastSyncError }));
  // Local changes stay preserved in localStorage
  return false;
}

function scheduleServerSync(logicalKey: LogicalCmsKey) {
  addPendingSyncKeys([logicalKey]);
  if (!adminAuthToken) return;

  if (syncTimer) {
    window.clearTimeout(syncTimer);
  }
  syncTimer = window.setTimeout(() => {
    const batch = Array.from(pendingSyncKeys);
    syncTimer = null;
    void pushKeysToServer(batch);
  }, 350);
}

function readArray<T>(key: string, fallback: T[]): T[] {
  const logicalKey = STORAGE_KEY_TO_LOGICAL[key];
  if (logicalKey && isAdminPreviewRuntime()) {
    const drafts = readLiveDraftMap();
    if (logicalKey in drafts && Array.isArray(drafts[logicalKey])) {
      return normalizeCmsMediaValue(drafts[logicalKey] as T[]);
    }
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as T[];
      if (Array.isArray(parsed)) return normalizeCmsMediaValue(parsed);
    }
  } catch {
    // Fallback to default dataset
  }
  return fallback;
}

function readObject<T>(key: string, fallback: T): T {
  const logicalKey = STORAGE_KEY_TO_LOGICAL[key];
  if (logicalKey && isAdminPreviewRuntime()) {
    const drafts = readLiveDraftMap();
    const draftVal = drafts[logicalKey];
    if (logicalKey in drafts && draftVal && typeof draftVal === 'object' && !Array.isArray(draftVal)) {
      return normalizeCmsMediaValue(draftVal as T);
    }
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as T;
      if (parsed && typeof parsed === 'object') return normalizeCmsMediaValue(parsed);
    }
  } catch {
    // Fallback to default dataset
  }
  return fallback;
}

const latestWrittenValues: Partial<Record<LogicalCmsKey, unknown>> = {};

function writeValue<T>(logicalKey: LogicalCmsKey, value: T): T {
  const storageKey = KEYS[logicalKey];
  if (logicalKey === 'cmsTranslations') {
    invalidateTranslationsCache();
  }
  latestWrittenValues[logicalKey] = value;
  const nowTs = Date.now();
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors; latestWrittenValues keeps payload intact for server sync
  }
  try {
    const meta = readLocalMeta();
    meta[logicalKey] = nowTs;
    writeLocalMeta(meta);
  } catch {
    // Ignore storage quota errors
  }
  const drafts = { ...readLiveDraftMap() };
  if (logicalKey in drafts) {
    delete drafts[logicalKey];
    persistLiveDraftMap(drafts);
    getLiveBroadcastChannel()?.postMessage({ type: 'sync-drafts', drafts });
  } else {
    getLiveBroadcastChannel()?.postMessage({ type: 'committed' });
  }
  window.dispatchEvent(new Event('pfd-cms-updated'));
  scheduleServerSync(logicalKey);
  return value;
}

function removeKey<T>(key: string, fallback: T): T {
  const logicalKey = STORAGE_KEY_TO_LOGICAL[key];
  if (logicalKey) {
    return writeValue(logicalKey, fallback);
  }
  if (key === KEYS.cmsTranslations) {
    invalidateTranslationsCache();
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
  window.dispatchEvent(new Event('pfd-cms-updated'));
  return fallback;
}

const SERVER_UPDATED_AT_KEY = 'pfd_cms_server_updated_at_v1';

let lastHydrateAt = 0;
let hydrateInFlight: Promise<void> | null = null;
let translationsHydrateInFlight: Promise<boolean> | null = null;
let bootstrapHydrated = false;

function readSavedServerUpdatedAt(): number {
  try {
    const raw = window.localStorage.getItem(SERVER_UPDATED_AT_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSavedServerUpdatedAt(ts: number): void {
  if (!Number.isFinite(ts) || ts <= 0) return;
  try {
    window.localStorage.setItem(SERVER_UPDATED_AT_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
}

function applyEngagementMetricsOverlay(rawEng: unknown): boolean {
  if (!rawEng || typeof rawEng !== 'object') return false;
  const srvEng = rawEng as Partial<EngagementMetricsStore>;
  const localEng = readEngagementOverlay();
  const srvToday = srvEng.todayUpdates ?? {};
  const srvNews = srvEng.news ?? {};
  const srvGallery = srvEng.gallery ?? {};
  const hasTodayDiff = Object.entries(srvToday).some(([id, entry]) => {
    const cur = localEng.todayUpdates[id];
    return !cur || cur.likesCount !== entry.likesCount || cur.viewsCount !== entry.viewsCount;
  });
  const hasNewsDiff = Object.entries(srvNews).some(([id, entry]) => {
    const cur = localEng.news[id];
    return !cur || cur.likesCount !== entry.likesCount || cur.viewsCount !== entry.viewsCount;
  });
  const hasGalleryDiff = Object.entries(srvGallery).some(([id, entry]) => {
    const cur = localEng.gallery[id];
    return (
      !cur ||
      cur.likesCount !== entry.likesCount ||
      (cur.sharesCount ?? 0) !== (entry.sharesCount ?? 0) ||
      (cur.commentsCount ?? 0) !== (entry.commentsCount ?? 0)
    );
  });

  if (hasTodayDiff || hasNewsDiff || hasGalleryDiff) {
    writeEngagementOverlay({
      todayUpdates: { ...localEng.todayUpdates, ...srvToday },
      news: { ...localEng.news, ...srvNews },
      gallery: { ...localEng.gallery, ...srvGallery },
    });
    return true;
  }
  return false;
}

// Synchronously hydrate CMS keys embedded in the HTML response before React's first render
(function hydrateBootstrapSnapshot() {
  if (typeof window === 'undefined') return;
  try {
    const boot = (window as unknown as { __PFD_BOOTSTRAP_CMS__?: Record<string, unknown> })
      .__PFD_BOOTSTRAP_CMS__;
    if (!boot || typeof boot !== 'object') return;
    if (typeof boot._updatedAt === 'number' && boot._updatedAt > 0) {
      writeSavedServerUpdatedAt(boot._updatedAt);
    }
    const serverMeta =
      boot._meta && typeof boot._meta === 'object' && !Array.isArray(boot._meta)
        ? (boot._meta as Record<string, number>)
        : {};
    const localMeta = readLocalMeta();
    let changed = false;

    for (const logicalKey of Object.keys(KEYS) as LogicalCmsKey[]) {
      if (!(logicalKey in boot)) continue;
      const storageKey = KEYS[logicalKey];
      const hasLocal = window.localStorage.getItem(storageKey) !== null;
      const serverTs = typeof serverMeta[logicalKey] === 'number' ? serverMeta[logicalKey] : 0;
      const localTs = typeof localMeta[logicalKey] === 'number' ? localMeta[logicalKey] : 0;
      if (shouldAcceptServerSnapshot(hasLocal, false, serverTs, localTs)) {
        window.localStorage.setItem(storageKey, JSON.stringify(boot[logicalKey]));
        if (logicalKey === 'cmsTranslations') {
          invalidateTranslationsCache();
        }
        if (serverTs > 0) localMeta[logicalKey] = serverTs;
        changed = true;
      }
    }

    applyEngagementMetricsOverlay(boot.engagementMetrics);
    if (changed) {
      writeLocalMeta(localMeta);
    }
    bootstrapHydrated = true;
    lastHydrateAt = Date.now();
  } catch {
    // Ignore storage/bootstrap errors
  }
})();

export const cmsStore = {
  wasBootstrapped(): boolean {
    return bootstrapHydrated;
  },

  setAdminPreviewRuntime(enabled: boolean) {
    adminPreviewRuntimeEnabled = enabled;
  },

  withoutLiveDraftOverlay<R>(fn: () => R): R {
    const prev = skipLiveDraftOverlay;
    skipLiveDraftOverlay = true;
    try {
      return fn();
    } finally {
      skipLiveDraftOverlay = prev;
    }
  },

  getLiveDraft<T>(logicalKey: LogicalCmsKey): T | undefined {
    const drafts = readLiveDraftMap();
    return logicalKey in drafts ? (drafts[logicalKey] as T) : undefined;
  },

  setLiveDraft(logicalKey: LogicalCmsKey, value: unknown) {
    const next = { ...readLiveDraftMap(), [logicalKey]: value };
    persistLiveDraftMap(next);
    if (logicalKey === 'cmsTranslations') {
      invalidateTranslationsCache();
    }
    getLiveBroadcastChannel()?.postMessage({ type: 'sync-drafts', drafts: next });
    window.dispatchEvent(new Event('pfd-cms-updated'));
  },

  clearLiveDraft(logicalKey: LogicalCmsKey) {
    const curr = readLiveDraftMap();
    if (!(logicalKey in curr)) return;
    const next = { ...curr };
    delete next[logicalKey];
    persistLiveDraftMap(next);
    if (logicalKey === 'cmsTranslations') {
      invalidateTranslationsCache();
    }
    getLiveBroadcastChannel()?.postMessage({ type: 'sync-drafts', drafts: next });
    window.dispatchEvent(new Event('pfd-cms-updated'));
  },

  discardAllLiveDrafts() {
    persistLiveDraftMap({});
    invalidateTranslationsCache();
    getLiveBroadcastChannel()?.postMessage({ type: 'sync-drafts', drafts: {} });
    window.dispatchEvent(new Event('pfd-cms-updated'));
  },

  getLiveDraftStatus(): { count: number; keys: LogicalCmsKey[] } {
    const keys = Object.keys(readLiveDraftMap()) as LogicalCmsKey[];
    return { count: keys.length, keys };
  },

  getLastSyncError(): CmsSyncErrorInfo | null {
    return lastSyncError;
  },

  clearLastSyncError(): void {
    lastSyncError = null;
  },

  getPendingSyncKeys(): LogicalCmsKey[] {
    return Array.from(pendingSyncKeys);
  },

  async commitAllLiveDrafts(): Promise<boolean> {
    const drafts = { ...readLiveDraftMap() };
    const entries = Object.entries(drafts) as [LogicalCmsKey, unknown][];
    if (entries.length === 0) return true;
    if (!adminAuthToken) {
      lastSyncError = {
        status: 401,
        code: 'AUTH_REQUIRED',
        message: 'เซสชันแอดมินหมดอายุหรือยังไม่ได้เข้าสู่ระบบ — กรุณาเข้าสู่ระบบใหม่อีกครั้งแล้วค่อยกดบันทึก',
        keys: entries.map(([k]) => k),
        timestamp: Date.now(),
      };
      window.dispatchEvent(new CustomEvent('pfd-cms-sync-error', { detail: lastSyncError }));
      return false;
    }
    const touchedKeys: LogicalCmsKey[] = [];
    for (const [k, v] of entries) {
      touchedKeys.push(k);
      if (k === 'menus' && Array.isArray(v)) {
        writeValue('menus', normalizeTopMenus(v as NavMenuItem[]));
      } else if (k === 'siteSettings' && v && typeof v === 'object') {
        writeValue('siteSettings', { ...(v as SiteSettings), copyright: LOCKED_COPYRIGHT });
      } else if (k === 'faqs' && Array.isArray(v)) {
        writeValue(
          'faqs',
          (v as FaqItem[]).map((item, idx) => ({ ...item, order: idx + 1 }))
        );
      } else {
        writeValue(k, v);
      }
    }
    const synced = await cmsStore.flushServerSync();
    if (synced) {
      persistLiveDraftMap({});
      getLiveBroadcastChannel()?.postMessage({ type: 'sync-drafts', drafts: {} });
      return true;
    }
    if (lastSyncError?.status !== 403) {
      addPendingSyncKeys(touchedKeys);
    }
    return false;
  },

  setAuthToken(token: string | null) {
    adminAuthToken = token;
    if (token) {
      void cmsStore.syncLocalToServer();
    }
  },

  async hydrateTranslations(options?: { force?: boolean }): Promise<boolean> {
    if (translationsHydrateInFlight) return translationsHydrateInFlight;
    const localMeta = readLocalMeta();
    let hasLocal = false;
    try {
      hasLocal =
        typeof window !== 'undefined' && window.localStorage.getItem(KEYS.cmsTranslations) !== null;
    } catch {
      hasLocal = false;
    }
    if (hasLocal && !options?.force && translationsSyncedThisSession && (localMeta.cmsTranslations || 0) > 0) {
      return true;
    }

    translationsHydrateInFlight = (async () => {
      try {
        const res = await fetch(
          options?.force ? '/backend/cms/translations?fresh=1' : '/backend/cms/translations',
          {
            cache: options?.force ? 'no-store' : 'no-cache',
            signal:
              typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                ? AbortSignal.timeout(8000)
                : undefined,
          }
        );
        if (!res.ok) return false;
        const data = (await res.json()) as {
          _meta?: Record<string, number>;
          cmsTranslations?: CmsTranslationsMap;
        };
        if (!data || typeof data.cmsTranslations !== 'object') return false;
        window.localStorage.setItem(KEYS.cmsTranslations, JSON.stringify(data.cmsTranslations));
        invalidateTranslationsCache();
        translationsSyncedThisSession = true;
        const nextMeta = readLocalMeta();
        nextMeta.cmsTranslations =
          typeof data._meta?.cmsTranslations === 'number' && data._meta.cmsTranslations > 0
            ? data._meta.cmsTranslations
            : Date.now();
        writeLocalMeta(nextMeta);
        window.dispatchEvent(new Event('pfd-cms-updated'));
        return true;
      } catch {
        return false;
      } finally {
        translationsHydrateInFlight = null;
      }
    })();

    return translationsHydrateInFlight;
  },

  async hydrateFromServer(options?: { force?: boolean }): Promise<void> {
    const now = Date.now();
    if (!options?.force && now - lastHydrateAt < 8000) {
      return hydrateInFlight ?? Promise.resolve();
    }
    if (hydrateInFlight) return hydrateInFlight;

    hydrateInFlight = (async () => {
      try {
        lastHydrateAt = Date.now();
        const localMetaSnapshot = readLocalMeta();
        const needsFullPayload = !isThaiLanguageActive() || isAdminRouteActive();

        // Fast lightweight version precheck when local cache is already warm
        if (!options?.force) {
          const hasCoreLocal =
            window.localStorage.getItem(KEYS.siteSettings) !== null &&
            window.localStorage.getItem(KEYS.banners) !== null &&
            window.localStorage.getItem(KEYS.todayUpdates) !== null &&
            window.localStorage.getItem(KEYS.schedules) !== null &&
            window.localStorage.getItem(KEYS.news) !== null &&
            window.localStorage.getItem(KEYS.works) !== null &&
            window.localStorage.getItem(KEYS.artists) !== null &&
            window.localStorage.getItem(KEYS.notificationCenter) !== null &&
            window.localStorage.getItem(KEYS.systemNotices) !== null &&
            Object.keys(localMetaSnapshot).length >= 5;
          const savedUpdatedAt = readSavedServerUpdatedAt();

          if (hasCoreLocal && savedUpdatedAt > 0) {
            try {
              const verRes = await fetch('/backend/cms/version', {
                cache: 'no-cache',
                signal:
                  typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                    ? AbortSignal.timeout(6000)
                    : undefined,
              });
              const verType = verRes.headers.get('content-type') || '';
              if (verRes.ok && verType.includes('application/json')) {
                const verData = (await verRes.json()) as {
                  _updatedAt?: number;
                  _meta?: Record<string, number>;
                };
                const srvUpdatedAt = typeof verData._updatedAt === 'number' ? verData._updatedAt : 0;
                const srvMeta =
                  verData._meta && typeof verData._meta === 'object' ? verData._meta : {};
                let metaMatches = srvUpdatedAt > 0 && srvUpdatedAt === savedUpdatedAt;
                if (metaMatches) {
                  for (const logicalKey of Object.keys(KEYS) as LogicalCmsKey[]) {
                    if (!needsFullPayload && logicalKey === 'cmsTranslations') continue;
                    const srvTs = typeof srvMeta[logicalKey] === 'number' ? srvMeta[logicalKey] : 0;
                    if (srvTs > 0) {
                      const hasLocal = window.localStorage.getItem(KEYS[logicalKey]) !== null;
                      const locTs =
                        typeof localMetaSnapshot[logicalKey] === 'number'
                          ? localMetaSnapshot[logicalKey]
                          : 0;
                      if (!hasLocal || srvTs !== locTs) {
                        metaMatches = false;
                        break;
                      }
                    }
                  }
                }
                if (metaMatches) {
                  return;
                }
              }
            } catch {
              // Fall through to full fetch or local cache
            }
          }
        }

        const cmsUrl = needsFullPayload
          ? options?.force
            ? '/backend/cms?fresh=1'
            : '/backend/cms'
          : options?.force
            ? '/backend/cms?lite=1&fresh=1'
            : '/backend/cms?lite=1';

        let serverData: Record<string, unknown> | null = null;
        try {
          const res = await fetch(cmsUrl, {
            cache: options?.force ? 'no-store' : 'no-cache',
            signal:
              typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                ? AbortSignal.timeout(20_000)
                : undefined,
          });
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (res.ok && ct.includes('application/json')) {
            serverData = (await res.json()) as Record<string, unknown>;
          }
        } catch {
          serverData = null;
        }

        if (isPocketBaseEnvConfigured()) {
          const pbSnapshot = await fetchCmsSnapshotFromPocketBase().catch(() => null);
          if (pbSnapshot && typeof pbSnapshot === 'object') {
            if (!serverData) {
              serverData = pbSnapshot;
            } else {
              const srvMeta =
                serverData._meta && typeof serverData._meta === 'object' && !Array.isArray(serverData._meta)
                  ? { ...(serverData._meta as Record<string, number>) }
                  : {};
              const pbMeta =
                pbSnapshot._meta && typeof pbSnapshot._meta === 'object' && !Array.isArray(pbSnapshot._meta)
                  ? (pbSnapshot._meta as Record<string, number>)
                  : {};
              const mergedData: Record<string, unknown> = { ...serverData };
              for (const logicalKey of Object.keys(KEYS) as LogicalCmsKey[]) {
                if (!(logicalKey in pbSnapshot)) continue;
                const sTs = typeof srvMeta[logicalKey] === 'number' ? srvMeta[logicalKey] : 0;
                const pTs = typeof pbMeta[logicalKey] === 'number' ? pbMeta[logicalKey] : 0;
                if (!(logicalKey in mergedData) || pTs > sTs) {
                  mergedData[logicalKey] = pbSnapshot[logicalKey];
                  if (pTs > 0) srvMeta[logicalKey] = pTs;
                }
              }
              mergedData._meta = srvMeta;
              if (typeof pbSnapshot._updatedAt === 'number') {
                mergedData._updatedAt = Math.max(
                  Number(mergedData._updatedAt || 0),
                  pbSnapshot._updatedAt
                );
              }
              serverData = mergedData;
            }
          }
        }

        if (!serverData || typeof serverData !== 'object') return;
        if (typeof serverData._updatedAt === 'number' && serverData._updatedAt > 0) {
          writeSavedServerUpdatedAt(serverData._updatedAt);
        }

        const serverMeta =
          serverData._meta && typeof serverData._meta === 'object' && !Array.isArray(serverData._meta)
            ? (serverData._meta as Record<string, number>)
            : {};
        const localMeta = readLocalMeta();
        let didUpdate = false;

        for (const logicalKey of Object.keys(KEYS) as LogicalCmsKey[]) {
          if (!(logicalKey in serverData)) continue;
          if (pendingSyncKeys.has(logicalKey)) continue;
          const storageKey = KEYS[logicalKey];
          const hasLocal = window.localStorage.getItem(storageKey) !== null;
          const serverTs = typeof serverMeta[logicalKey] === 'number' ? serverMeta[logicalKey] : 0;
          const localTs = typeof localMeta[logicalKey] === 'number' ? localMeta[logicalKey] : 0;

          // Converge non-pending keys only to strictly newer snapshots so older in-flight GETs cannot revert fresh deletes
          const shouldHydrate = shouldAcceptServerSnapshot(
            hasLocal,
            Boolean(options?.force),
            serverTs,
            localTs
          );

          if (shouldHydrate) {
            if (logicalKey === 'fanGalleryItems' && Array.isArray(serverData[logicalKey])) {
              const serverFan = serverData[logicalKey] as GalleryItem[];
              const deletedIds = readDeletedFanGalleryIds();
              const filteredServerFan = serverFan.filter((i) => !deletedIds.has(i.id));
              if (options?.force) {
                window.localStorage.setItem(storageKey, JSON.stringify(filteredServerFan));
              } else {
                const localFan = readArray<GalleryItem>(KEYS.fanGalleryItems, []);
                const seenIds = new Set(filteredServerFan.map((i) => i.id));
                const recentThreshold = Date.now() - 120_000;
                const pendingLocal = localFan.filter(
                  (i) =>
                    !seenIds.has(i.id) &&
                    !deletedIds.has(i.id) &&
                    typeof i.uploadedAt === 'number' &&
                    i.uploadedAt >= recentThreshold
                );
                window.localStorage.setItem(storageKey, JSON.stringify([...pendingLocal, ...filteredServerFan]));
              }
            } else {
              window.localStorage.setItem(storageKey, JSON.stringify(serverData[logicalKey]));
            }
            if (logicalKey === 'cmsTranslations') {
              invalidateTranslationsCache();
            }
            if (serverTs > 0) localMeta[logicalKey] = serverTs;
            didUpdate = true;
          }
        }

        if (serverData.engagementMetrics && typeof serverData.engagementMetrics === 'object') {
          const srvEng = serverData.engagementMetrics as Partial<EngagementMetricsStore>;
          const localEng = readEngagementOverlay();
          const srvToday = srvEng.todayUpdates ?? {};
          const srvNews = srvEng.news ?? {};
          const srvGallery = srvEng.gallery ?? {};
          const hasTodayDiff = Object.entries(srvToday).some(([id, entry]) => {
            const cur = localEng.todayUpdates[id];
            return !cur || cur.likesCount !== entry.likesCount || cur.viewsCount !== entry.viewsCount;
          });
          const hasNewsDiff = Object.entries(srvNews).some(([id, entry]) => {
            const cur = localEng.news[id];
            return !cur || cur.likesCount !== entry.likesCount || cur.viewsCount !== entry.viewsCount;
          });
          const hasGalleryDiff = Object.entries(srvGallery).some(([id, entry]) => {
            const cur = localEng.gallery[id];
            return (
              !cur ||
              cur.likesCount !== entry.likesCount ||
              (cur.sharesCount ?? 0) !== (entry.sharesCount ?? 0) ||
              (cur.commentsCount ?? 0) !== (entry.commentsCount ?? 0)
            );
          });

          if (hasTodayDiff || hasNewsDiff || hasGalleryDiff) {
            writeEngagementOverlay({
              todayUpdates: { ...localEng.todayUpdates, ...srvToday },
              news: { ...localEng.news, ...srvNews },
              gallery: { ...localEng.gallery, ...srvGallery },
            });
            didUpdate = true;
          }
        }

        if (didUpdate) {
          writeLocalMeta(localMeta);
          window.dispatchEvent(new Event('pfd-cms-updated'));
        }
      } catch {
        // Offline / dev cold boot fallback gracefully to localStorage
      } finally {
        hydrateInFlight = null;
      }
    })();

    return hydrateInFlight;
  },

  async syncLocalToServer(): Promise<void> {
    if (!adminAuthToken) return;
    try {
      const res = await fetch('/backend/cms?fresh=1', { cache: 'no-store' });
      const serverData = res.ok
        ? ((await res.json()) as Record<string, unknown>)
        : {};
      const serverMeta =
        serverData._meta && typeof serverData._meta === 'object' && !Array.isArray(serverData._meta)
          ? (serverData._meta as Record<string, number>)
          : {};
      const localMeta = readLocalMeta();

      const keysToUpload: LogicalCmsKey[] = [];
      let didHydrateFromServer = false;

      for (const logicalKey of Object.keys(KEYS) as LogicalCmsKey[]) {
        const storageKey = KEYS[logicalKey];
        const hasLocal = window.localStorage.getItem(storageKey) !== null;
        const hasServer = logicalKey in serverData;
        const serverTs = typeof serverMeta[logicalKey] === 'number' ? serverMeta[logicalKey] : 0;
        const localTs = typeof localMeta[logicalKey] === 'number' ? localMeta[logicalKey] : 0;

        if (pendingSyncKeys.has(logicalKey) || (hasLocal && !hasServer)) {
          keysToUpload.push(logicalKey);
        } else if (hasServer && shouldAcceptServerSnapshot(hasLocal, false, serverTs, localTs)) {
          // Pull strictly newer server state rather than clobbering fresh local edits with stale cache
          window.localStorage.setItem(storageKey, JSON.stringify(serverData[logicalKey]));
          if (logicalKey === 'cmsTranslations') {
            invalidateTranslationsCache();
          }
          if (serverTs > 0) localMeta[logicalKey] = serverTs;
          didHydrateFromServer = true;
        }
      }

      if (didHydrateFromServer) {
        writeLocalMeta(localMeta);
        window.dispatchEvent(new Event('pfd-cms-updated'));
      }

      if (keysToUpload.length > 0) {
        await pushKeysToServer(keysToUpload);
      }
    } catch {
      // Ignore sync errors
    }
  },

  async flushServerSync(): Promise<boolean> {
    if (syncTimer) {
      window.clearTimeout(syncTimer);
      syncTimer = null;
    }
    const batch = Array.from(pendingSyncKeys);
    if (batch.length === 0) return true;
    return await pushKeysToServer(batch);
  },

  async syncAllWebsiteData(): Promise<{ ok: boolean; syncedKeys: number }> {
    let pushed = true;
    let pushedCount = 0;
    if (adminAuthToken || (isPocketBaseEnvConfigured() && isPocketBaseAdminAuthenticated())) {
      const localKeys = (Object.keys(KEYS) as LogicalCmsKey[]).filter((k) => {
        try {
          return window.localStorage.getItem(KEYS[k]) !== null;
        } catch {
          return false;
        }
      });
      if (localKeys.length > 0) {
        pushed = await pushKeysToServer(localKeys);
        pushedCount = localKeys.length;
      }
    }
    await Promise.all([
      cmsStore.hydrateFromServer({ force: true }),
      cmsStore.hydrateTranslations({ force: true }),
    ]);
    getLiveBroadcastChannel()?.postMessage({ type: 'committed' });
    window.dispatchEvent(new Event('pfd-cms-updated'));
    return { ok: pushed, syncedKeys: pushedCount };
  },

  // 1. Hero Banners
  getHeroBanners: () => readArray<HeroBannerItem>(KEYS.banners, defaultHeroBanners),
  saveHeroBanners: (items: HeroBannerItem[]) => writeValue('banners', items),
  resetHeroBanners: () => removeKey(KEYS.banners, defaultHeroBanners),

  // 2. TODAY UPDATE (merged with persisted likes & views)
  getTodayUpdates: () => {
    const list = readArray<TodayUpdateItem>(KEYS.todayUpdates, defaultTodayUpdates);
    const overlay = readEngagementOverlay().todayUpdates;
    return list.map((item) => {
      const m = overlay[item.id];
      const normalizedLink = isLegacyBlogUrl(item.linkUrl) ? '/schedule' : item.linkUrl;
      return m
        ? { ...item, linkUrl: normalizedLink, likesCount: m.likesCount, viewsCount: m.viewsCount }
        : normalizedLink !== item.linkUrl
          ? { ...item, linkUrl: normalizedLink }
          : item;
    });
  },
  saveTodayUpdates: (items: TodayUpdateItem[]) => writeValue('todayUpdates', items),
  resetTodayUpdates: () => removeKey(KEYS.todayUpdates, defaultTodayUpdates),

  // 3. DICE ROLL 3D Gimmick Picks
  getDicePicks: () =>
    readArray<DiceRollPick>(KEYS.dicePicks, defaultDicePicks).map((pick) => {
      const normalizedTarget = normalizeDicetubeUrl(pick.targetPath);
      return normalizedTarget !== pick.targetPath ? { ...pick, targetPath: normalizedTarget } : pick;
    }),
  saveDicePicks: (items: DiceRollPick[]) => writeValue('dicePicks', items),
  resetDicePicks: () => removeKey(KEYS.dicePicks, defaultDicePicks),

  // 4. Legacy News Items (BLOG removed)
  getNews: () => {
    const list = readArray<NewsItem>(KEYS.news, newsItems);
    const seedById = new Map(newsItems.map((seed) => [seed.id, seed]));
    const combined = list;
    const overlay = readEngagementOverlay().news;
    const hydrated = combined.map((item, idx) => {
      const seed = seedById.get(item.id);
      const m = overlay[item.id];
      const fallbackInlineImg = item.inlineImage ?? seed?.inlineImage ?? item.coverImage;
      const fallbackCredit =
        item.inlineImageCredit?.trim() || seed?.inlineImageCredit?.trim() || 'Cr. Unkown';
      const inlineImages =
        Array.isArray(item.inlineImages) && item.inlineImages.length > 0
          ? item.inlineImages.map((img, i) => ({
              ...img,
              id: img.id || `img-${item.id}-${i + 1}`,
              credit: img.credit?.trim() || 'Cr. Unkown',
            }))
          : fallbackInlineImg
            ? [
                {
                  id: `img-${item.id}-1`,
                  url: fallbackInlineImg,
                  credit: fallbackCredit,
                  creditUrl: item.inlineImageCreditUrl ?? seed?.inlineImageCreditUrl,
                },
              ]
            : [];
      const fallbackIcymiTitle = item.icymiTitle ?? seed?.icymiTitle;
      const fallbackIcymiQuote = item.icymiQuote ?? seed?.icymiQuote;
      const icymiBlocks =
        Array.isArray(item.icymiBlocks) && item.icymiBlocks.length > 0
          ? item.icymiBlocks
          : fallbackIcymiTitle || fallbackIcymiQuote
            ? [
                {
                  id: `icymi-${item.id}-1`,
                  title: fallbackIcymiTitle || 'ICYMI',
                  quote: fallbackIcymiQuote || '',
                },
              ]
            : [];

      return {
        ...seed,
        ...item,
        storyLabel: item.storyLabel ?? seed?.storyLabel ?? 'THE STORY',
        watermarkText: item.watermarkText ?? seed?.watermarkText,
        subtitleHeading: item.subtitleHeading ?? seed?.subtitleHeading,
        coverFocalPoint: item.coverFocalPoint ?? 'center',
        heroImage: item.heroImage ?? seed?.heroImage,
        inlineImage: fallbackInlineImg,
        inlineImageCredit: fallbackCredit,
        inlineImageCreditUrl: item.inlineImageCreditUrl ?? seed?.inlineImageCreditUrl,
        inlineImages,
        lyricsBlock: item.lyricsBlock ?? seed?.lyricsBlock,
        showLyricsBlock:
          typeof item.showLyricsBlock === 'boolean'
            ? item.showLyricsBlock
            : Boolean(item.lyricsBlock ?? seed?.lyricsBlock),
        icymiTitle: fallbackIcymiTitle,
        icymiQuote: fallbackIcymiQuote,
        icymiBlocks,
        bullets: item.bullets ?? seed?.bullets,
        placement: item.placement ?? 'auto',
        order: typeof item.order === 'number' ? item.order : idx + 1,
        authorInitial:
          item.authorInitial ??
          seed?.authorInitial ??
          (item.author?.trim()?.[0]?.toUpperCase() || 'P'),
        likesCount: m ? m.likesCount : item.likesCount ?? seed?.likesCount ?? 0,
        viewsCount: m ? m.viewsCount : item.viewsCount ?? seed?.viewsCount ?? 0,
      };
    });
    return hydrated.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  },
  saveNews: (items: NewsItem[]) => writeValue('news', items),
  resetNews: () => removeKey(KEYS.news, newsItems),

  // Persisted Engagement Tracking (Likes, Shares & Views)
  getLikedIds(scope: 'today-update' | 'news' | 'gallery'): Record<string, boolean> {
    try {
      const raw = window.localStorage.getItem(LIKED_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, Record<string, boolean>>;
        return parsed[scope] ?? {};
      }
    } catch {
      // Ignore
    }
    return {};
  },
  toggleLikedLocal(scope: 'today-update' | 'news' | 'gallery', id: string): boolean {
    try {
      const raw = window.localStorage.getItem(LIKED_LOCAL_KEY);
      const parsed: Record<string, Record<string, boolean>> = raw ? JSON.parse(raw) : {};
      const nextLiked = !(parsed[scope]?.[id]);
      parsed[scope] = { ...(parsed[scope] ?? {}), [id]: nextLiked };
      window.localStorage.setItem(LIKED_LOCAL_KEY, JSON.stringify(parsed));
      return nextLiked;
    } catch {
      return true;
    }
  },
  setGalleryCommentCount(id: string, commentsCount: number): void {
    const overlay = readEngagementOverlay();
    const prev = overlay.gallery[id] ?? { likesCount: 0, viewsCount: 0, sharesCount: 0 };
    overlay.gallery[id] = {
      ...prev,
      commentsCount: Math.max(0, Math.floor(commentsCount)),
    };
    writeEngagementOverlay(overlay);
    window.dispatchEvent(new Event('pfd-cms-updated'));
  },
  async recordEngagement(params: {
    scope: 'today-update' | 'news' | 'gallery';
    id: string;
    action: 'like' | 'unlike' | 'view' | 'share';
    baselineLikes: number;
    baselineViews: number;
    baselineShares?: number;
    baselineComments?: number;
  }): Promise<void> {
    const {
      scope,
      id,
      action,
      baselineLikes,
      baselineViews,
      baselineShares = 0,
      baselineComments = 0,
    } = params;
    const scopeKey =
      scope === 'today-update' ? 'todayUpdates' : scope === 'news' ? 'news' : 'gallery';
    const overlay = readEngagementOverlay();
    const prev = overlay[scopeKey][id] ?? {
      likesCount: baselineLikes,
      viewsCount: baselineViews,
      sharesCount: baselineShares,
      commentsCount: baselineComments,
    };
    const optimistic: EngagementMetricEntry = {
      likesCount:
        action === 'like'
          ? prev.likesCount + 1
          : action === 'unlike'
            ? Math.max(0, prev.likesCount - 1)
            : prev.likesCount,
      viewsCount: action === 'view' ? prev.viewsCount + 1 : prev.viewsCount,
      sharesCount:
        action === 'share' ? (prev.sharesCount ?? baselineShares) + 1 : prev.sharesCount ?? baselineShares,
      commentsCount: prev.commentsCount ?? baselineComments,
    };
    overlay[scopeKey][id] = optimistic;
    writeEngagementOverlay(overlay);
    window.dispatchEvent(new Event('pfd-cms-updated'));

    try {
      const res = await fetch('/backend/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          id,
          action,
          baselineLikes,
          baselineViews,
          baselineShares,
        }),
      });
      if (res.ok) {
        const serverRes = (await res.json()) as {
          likesCount?: number;
          viewsCount?: number;
          sharesCount?: number;
          commentsCount?: number;
        };
        if (typeof serverRes.likesCount === 'number' && typeof serverRes.viewsCount === 'number') {
          const refreshed = readEngagementOverlay();
          const currentLocal = refreshed[scopeKey][id];
          refreshed[scopeKey][id] = {
            likesCount: serverRes.likesCount,
            viewsCount: serverRes.viewsCount,
            sharesCount:
              typeof serverRes.sharesCount === 'number'
                ? serverRes.sharesCount
                : currentLocal?.sharesCount ?? baselineShares,
            commentsCount:
              typeof serverRes.commentsCount === 'number'
                ? serverRes.commentsCount
                : currentLocal?.commentsCount ?? baselineComments,
          };
          writeEngagementOverlay(refreshed);
          window.dispatchEvent(new Event('pfd-cms-updated'));
        }
      }
    } catch {
      // Optimistic local state stays intact
    }
  },

  // 5. Schedules (official & admin-managed schedule events only)
  getSchedules: () => readArray<ScheduleEvent>(KEYS.schedules, scheduleEvents),
  saveSchedules: (items: ScheduleEvent[]) => writeValue('schedules', items),
  resetSchedules: () => removeKey(KEYS.schedules, scheduleEvents),

  // 6. Works & Work Category Blocks
  getWorks: () =>
    readArray<WorkItem>(KEYS.works, workItems).filter(
      (item) => item.categorySlug === 'music' || item.categorySlug === 'albums'
    ),
  saveWorks: (items: WorkItem[]) => writeValue('works', items),
  resetWorks: () => removeKey(KEYS.works, workItems),

  getWorkCategoryBlocks: (): WorkCategoryBlock[] => {
    const saved = readArray<WorkCategoryBlock>(KEYS.workCategoryBlocks, workCategoryBlocks);
    if (!Array.isArray(saved) || saved.length === 0) return workCategoryBlocks;
    const defBySlug = new Map(workCategoryBlocks.map((b) => [b.slug, b]));
    return saved.map((item) => {
      const defBlock = defBySlug.get(item.slug);
      return defBlock
        ? {
            ...defBlock,
            ...item,
            coverImage: item.coverImage ?? defBlock.coverImage,
            images: item.images ?? defBlock.images,
          }
        : item;
    });
  },
  saveWorkCategoryBlocks: (blocks: WorkCategoryBlock[]) =>
    writeValue('workCategoryBlocks', blocks),

  // 7. Gallery (merges fan uploads + admin/default gallery items)
  getFanGalleryItems: () => readArray<GalleryItem>(KEYS.fanGalleryItems, []),
  saveFanGalleryItems: (items: GalleryItem[]) => writeValue('fanGalleryItems', items),
  addFanGalleryItem: (item: GalleryItem) => {
    unmarkFanGalleryDeleted(item.id);
    const existing = readArray<GalleryItem>(KEYS.fanGalleryItems, []);
    const next = [item, ...existing.filter((x) => x.id !== item.id)];
    try {
      window.localStorage.setItem(KEYS.fanGalleryItems, JSON.stringify(next));
      const meta = readLocalMeta();
      meta.fanGalleryItems = item.uploadedAt || Date.now();
      writeLocalMeta(meta);
    } catch {
      // Ignore storage quota errors
    }
    getLiveBroadcastChannel()?.postMessage({ type: 'committed' });
    window.dispatchEvent(new Event('pfd-cms-updated'));
    return next;
  },
  removeFanGalleryItem: (id: string) => {
    markFanGalleryDeleted(id);
    const existingFan = readArray<GalleryItem>(KEYS.fanGalleryItems, []);
    const nextFan = existingFan.filter((x) => x.id !== id);
    const existingAdmin = readArray<GalleryItem>(KEYS.galleryItems, galleryItems);
    const nextAdmin = existingAdmin.filter((x) => x.id !== id);
    try {
      window.localStorage.setItem(KEYS.fanGalleryItems, JSON.stringify(nextFan));
      if (nextAdmin.length !== existingAdmin.length) {
        window.localStorage.setItem(KEYS.galleryItems, JSON.stringify(nextAdmin));
      }
      const meta = readLocalMeta();
      meta.fanGalleryItems = Date.now();
      writeLocalMeta(meta);
    } catch {
      // Ignore storage quota errors
    }
    getLiveBroadcastChannel()?.postMessage({ type: 'committed' });
    window.dispatchEvent(new Event('pfd-cms-updated'));
    return nextFan;
  },
  async syncGalleryFromServer(): Promise<GalleryItem[]> {
    try {
      const res = await fetch('/backend/gallery/items?fresh=1', { cache: 'no-store' });
      if (!res.ok) return cmsStore.getGalleryItems();
      const data = (await res.json()) as { items?: GalleryItem[] };
      if (Array.isArray(data.items)) {
        const deletedIds = readDeletedFanGalleryIds();
        const filteredServer = data.items.filter((i) => !deletedIds.has(i.id));
        const localFan = readArray<GalleryItem>(KEYS.fanGalleryItems, []);
        const seen = new Set(filteredServer.map((i) => i.id));
        const recentThreshold = Date.now() - 120_000;
        const recentLocalOnly = localFan.filter(
          (i) =>
            !seen.has(i.id) &&
            !deletedIds.has(i.id) &&
            typeof i.uploadedAt === 'number' &&
            i.uploadedAt >= recentThreshold
        );
        const merged = [...recentLocalOnly, ...filteredServer];
        window.localStorage.setItem(KEYS.fanGalleryItems, JSON.stringify(merged));
        const meta = readLocalMeta();
        meta.fanGalleryItems = Date.now();
        writeLocalMeta(meta);
        window.dispatchEvent(new Event('pfd-cms-updated'));
      }
    } catch {
      // Keep local items if offline
    }
    return cmsStore.getGalleryItems();
  },
  getGalleryItems: (): GalleryItem[] => {
    const fanItems = readArray<GalleryItem>(KEYS.fanGalleryItems, []);
    const storedBase = readArray<GalleryItem>(KEYS.galleryItems, galleryItems).filter(
      (item) => item && !LEGACY_DEFAULT_GALLERY_IDS.has(item.id)
    );
    const galleryOverlay = readEngagementOverlay().gallery;
    const seen = new Set<string>();
    const combined: GalleryItem[] = [];
    for (const item of [...fanItems, ...storedBase]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        const mediaKind = resolveGalleryMediaKind(item);
        const cleanedTags = (item.tags || []).filter(
          (tag) => tag.trim().toLowerCase() !== '#sonraymusic'
        );
        const metric = galleryOverlay[item.id];
        combined.push({
          ...item,
          tags: cleanedTags.length > 0 ? cleanedTags : ['#DICE_SONRAY'],
          mediaKind,
          albumId: mediaKind === 'video' ? 'alb-video' : 'alb-image',
          albumTitle: mediaKind === 'video' ? 'Video' : 'Image',
          likesCount: metric ? metric.likesCount : item.likesCount ?? 0,
          sharesCount: metric ? metric.sharesCount ?? item.sharesCount ?? 0 : item.sharesCount ?? 0,
          commentsCount: metric ? metric.commentsCount ?? item.commentsCount ?? 0 : item.commentsCount ?? 0,
        });
      }
    }
    return combined;
  },
  saveGalleryItems: (items: GalleryItem[]) => {
    const fanItems = items.filter((i) => i.isFanUpload);
    const adminItems = items.filter((i) => !i.isFanUpload && !LEGACY_DEFAULT_GALLERY_IDS.has(i.id));
    writeValue('fanGalleryItems', fanItems);
    return writeValue('galleryItems', adminItems);
  },
  resetGalleryItems: () => removeKey(KEYS.galleryItems, galleryItems),
  getGalleryAlbums: (): GalleryAlbum[] => galleryAlbums,
  saveGalleryAlbums: (items: GalleryAlbum[]) => writeValue('galleryAlbums', items),

  // 8. Artists, Facts & DICE Category Blocks
  getArtists: () =>
    readArray<ArtistMember>(KEYS.artists, artistMembers).map((member) => {
      const tag = (member?.hashtag || '').trim();
      if (tag === '#OTTOsippavich' || member?.id === 'mem-otto' && !tag) {
        return { ...member, hashtag: '#OTTOsippavitch' };
      }
      if (tag === '#FRAMEthanannat' || tag === '#FRAMEthanapat' || (member?.id === 'mem-frame' && !tag)) {
        return { ...member, hashtag: '#FRAMEtanannat' };
      }
      return member;
    }),
  saveArtists: (items: ArtistMember[]) => writeValue('artists', items),
  resetArtists: () => removeKey(KEYS.artists, artistMembers),
  getArtistFacts: () =>
    readArray<{ label: string; value: string }>(KEYS.artistFacts, officialArtistFacts),
  saveArtistFacts: (items: { label: string; value: string }[]) =>
    writeValue('artistFacts', items),
  getDiceCategoryBlocks: (): DiceCategoryBlock[] => {
    const saved = readArray<DiceCategoryBlock>(KEYS.diceCategoryBlocks, defaultDiceCategoryBlocks);
    if (!Array.isArray(saved) || saved.length === 0) return defaultDiceCategoryBlocks;
    const defBySlug = new Map(defaultDiceCategoryBlocks.map((b) => [b.slug, b]));
    return saved.map((item) => {
      const defBlock = defBySlug.get(item.slug);
      return defBlock
        ? {
            ...defBlock,
            ...item,
            coverImage: item.coverImage ?? defBlock.coverImage,
            images: item.images ?? defBlock.images,
          }
        : item;
    });
  },
  saveDiceCategoryBlocks: (blocks: DiceCategoryBlock[]) =>
    writeValue('diceCategoryBlocks', blocks),

  // 9. Extensions (Chart / Live Count)
  getCharts: () => readArray<DiceChartEntry>(KEYS.charts, diceChartEntries),
  saveCharts: (items: DiceChartEntry[]) => writeValue('charts', items),
  resetCharts: () => removeKey(KEYS.charts, diceChartEntries),

  getLiveCounters: () => readArray<DiceLiveCounterItem>(KEYS.liveCounters, diceLiveCounters),
  saveLiveCounters: (items: DiceLiveCounterItem[]) => writeValue('liveCounters', items),
  resetLiveCounters: () => removeKey(KEYS.liveCounters, diceLiveCounters),

  // 10. Menus, Mega Menu Columns & Spotlights, Fanbases, Site Settings & Homepage Sections Visibility/Order
  getMenus: () => normalizeTopMenus(readArray<NavMenuItem>(KEYS.menus, navMenuItems)),
  saveMenus: (items: NavMenuItem[]) => writeValue('menus', normalizeTopMenus(items)),
  resetMenus: () => removeKey(KEYS.menus, navMenuItems),

  getMegaMenuColumns: (): MegaMenuColumn[] => {
    const saved = readArray<MegaMenuColumn>(KEYS.megaColumns, megaMenuColumns);
    return Array.isArray(saved)
      ? saved
          .filter((col): col is MegaMenuColumn => Boolean(col && typeof col === 'object' && col.id))
          .map((col) => {
            const links = Array.isArray(col.links)
              ? col.links
                  .filter(
                    (lnk) =>
                      lnk.id !== 'mm-exp-blog' &&
                      lnk.id !== 'mm-w-documentary' &&
                      !isLegacyBlogUrl(lnk.href) &&
                      !isLegacyDocumentaryUrl(lnk.href)
                  )
                  .map((lnk) => {
                    const normalizedHref =
                      lnk.id === 'mm-w-dicetube' || /^https?:\/\/dicetube\.prizefordice\.com/i.test(String(lnk.href || ''))
                        ? normalizeDicetubeUrl(lnk.href) || '/dicetube'
                        : lnk.href;
                    return normalizedHref !== lnk.href ? { ...lnk, href: normalizedHref } : lnk;
                  })
              : [];

            if (col.id === 'col-prize') {
              const hasGiveAway = links.some(
                (lnk) =>
                  lnk.id === 'mm-p-giveaway' ||
                  String(lnk.href || '').trim().toLowerCase() === '/giveaway'
              );
              if (!hasGiveAway) {
                const giveawayLink = {
                  id: 'mm-p-giveaway',
                  label: 'GiveAway',
                  href: '/GiveAway',
                  isVisible: true,
                };
                const fansubIdx = links.findIndex(
                  (lnk) =>
                    lnk.id === 'mm-p-fansub' ||
                    String(lnk.href || '').includes('fansub.prizefordice.com')
                );
                if (fansubIdx >= 0) {
                  links.splice(fansubIdx, 0, giveawayLink);
                } else {
                  links.push(giveawayLink);
                }
              }
            }

            return {
              ...col,
              href: normalizeDicetubeUrl(col.href) || col.href,
              links,
            };
          })
      : megaMenuColumns;
  },
  saveMegaMenuColumns: (cols: MegaMenuColumn[]) => writeValue('megaColumns', cols),
  resetMegaMenuColumns: () => removeKey(KEYS.megaColumns, megaMenuColumns),

  getFanbases: (): FanbaseEntry[] => {
    const saved = readArray<FanbaseEntry>(KEYS.fanbases, defaultFanbases);
    return Array.isArray(saved)
      ? saved
          .filter((item): item is FanbaseEntry => Boolean(item && typeof item === 'object' && item.id))
          .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      : defaultFanbases;
  },
  saveFanbases: (items: FanbaseEntry[]) => writeValue('fanbases', items),
  resetFanbases: () => removeKey(KEYS.fanbases, defaultFanbases),

  getSpotlights: () =>
    readArray<MegaMenuSpotlight>(KEYS.spotlights, megaMenuSpotlights)
      .filter((sp) => !isLegacyBlogUrl(sp.targetSection))
      .map((sp) => {
        const normalizedTarget = normalizeDicetubeUrl(sp.targetSection);
        return normalizedTarget !== sp.targetSection ? { ...sp, targetSection: normalizedTarget } : sp;
      }),
  saveSpotlights: (items: MegaMenuSpotlight[]) => writeValue('spotlights', items),
  resetSpotlights: () => removeKey(KEYS.spotlights, megaMenuSpotlights),

  getSiteSettings: (): SiteSettings => {
    const saved = readObject<SiteSettings>(KEYS.siteSettings, siteSettings);
    const savedSocial = Array.isArray(saved.socialLinks) ? saved.socialLinks : [];
    const filteredSocial = savedSocial.filter((l) => {
      const u = (l?.url || '').toLowerCase();
      const h = (l?.handle || '').toLowerCase();
      return (
        !u.includes('facebook.com/prizefordice') &&
        !u.includes('instagram.com/prizefordice') &&
        h !== 'prizefordice_th'
      );
    });
    const isLegacyArtistOnlyLinks =
      filteredSocial.length > 0 &&
      filteredSocial.every((l) => {
        const h = (l?.handle || '').toLowerCase();
        return h.includes('dice.sonray') || h.includes('dice_sonray');
      });
    const rawLogo = (saved.websiteLogo || '').trim();
    const resolvedWebsiteLogo =
      !rawLogo ||
      rawLogo === LEGACY_BANNER_LOGO_BK ||
      rawLogo === LEGACY_BANNER_LOGO_WT
        ? siteSettings.websiteLogo
        : rawLogo;

    return {
      ...siteSettings,
      ...saved,
      websiteLogo: resolvedWebsiteLogo,
      socialLinks:
        filteredSocial.length === 0 || isLegacyArtistOnlyLinks
          ? siteSettings.socialLinks
          : filteredSocial,
      copyright: LOCKED_COPYRIGHT,
      aboutWebsite: {
        ...siteSettings.aboutWebsite!,
        ...(saved.aboutWebsite ?? {}),
        highlights: saved.aboutWebsite?.highlights ?? siteSettings.aboutWebsite!.highlights,
      },
      contactPage: {
        ...siteSettings.contactPage!,
        ...(saved.contactPage ?? {}),
        channels: saved.contactPage?.channels ?? siteSettings.contactPage!.channels,
      },
      maintenanceMode: {
        ...siteSettings.maintenanceMode!,
        ...(saved.maintenanceMode ?? {}),
      },
      pageOverrides:
        saved.pageOverrides && typeof saved.pageOverrides === 'object' && !Array.isArray(saved.pageOverrides)
          ? saved.pageOverrides
          : {},
      customBlocks: Array.isArray(saved.customBlocks) ? saved.customBlocks : [],
    };
  },
  saveSiteSettings: (settings: SiteSettings) =>
    writeValue('siteSettings', { ...settings, copyright: LOCKED_COPYRIGHT }),
  resetSiteSettings: () => removeKey(KEYS.siteSettings, siteSettings),

  getHomepageSections: (): HomepageSectionConfig[] => {
    const saved = readArray<HomepageSectionConfig>(KEYS.homepageSections, homepageSections).filter(
      (sec) => sec.id !== 'little-galaxy' && (sec.id as string) !== 'news'
    );
    const activeDefaults = homepageSections.filter(
      (sec) => sec.id !== 'little-galaxy' && (sec.id as string) !== 'news'
    );
    if (!Array.isArray(saved) || saved.length === 0) {
      return activeDefaults;
    }
    const existingIds = new Set(saved.map((item) => item.id));
    const missing = activeDefaults.filter((def) => !existingIds.has(def.id));
    if (missing.length === 0) {
      return saved;
    }

    const merged = [...saved, ...missing];
    return merged.map((sec, idx) => ({ ...sec, order: idx + 1 }));
  },
  saveHomepageSections: (sections: HomepageSectionConfig[]) =>
    writeValue('homepageSections', sections),
  resetHomepageSections: () => removeKey(KEYS.homepageSections, homepageSections),

  getPrizeGuideConfig: (): PrizeGuideConfig => {
    const saved = readObject<PrizeGuideConfig>(KEYS.prizeGuide, defaultPrizeGuideConfig);

    return {
      ...defaultPrizeGuideConfig,
      ...saved,
      showDocumentary: false,
      documentaryButtonLabel: '',
      documentaryUrl: '',
      documentaryMembersImage: '',
      banners: (() => {
        const defaultBanners = defaultPrizeGuideConfig.banners.filter(
          (b) => b.id !== 'pg-gallery' && b.href !== '/gallery'
        );
        if (Array.isArray(saved.banners) && saved.banners.length > 0) {
          const cleaned = saved.banners.filter(
            (b) => b.id !== 'pg-gallery' && b.href !== '/gallery'
          );
          return cleaned.length > 0 ? cleaned : defaultBanners;
        }
        return defaultBanners;
      })(),
      directory: {
        showDirectory: saved.directory?.showDirectory ?? defaultPrizeGuideConfig.directory!.showDirectory,
        groupSocials:
          saved.directory?.groupSocials && saved.directory.groupSocials.length > 0
            ? saved.directory.groupSocials
            : defaultPrizeGuideConfig.directory!.groupSocials,
        youtubeChannels:
          saved.directory?.youtubeChannels && saved.directory.youtubeChannels.length > 0
            ? saved.directory.youtubeChannels
            : defaultPrizeGuideConfig.directory!.youtubeChannels,
        streamingPlatforms:
          saved.directory?.streamingPlatforms && saved.directory.streamingPlatforms.length > 0
            ? saved.directory.streamingPlatforms
            : defaultPrizeGuideConfig.directory!.streamingPlatforms,
        sonrayEmails:
          saved.directory?.sonrayEmails && saved.directory.sonrayEmails.length > 0
            ? saved.directory.sonrayEmails
            : defaultPrizeGuideConfig.directory!.sonrayEmails,
      },
    };
  },
  savePrizeGuideConfig: (config: PrizeGuideConfig) => writeValue('prizeGuide', config),
  resetPrizeGuideConfig: () => removeKey(KEYS.prizeGuide, defaultPrizeGuideConfig),

  getFaqs: (): FaqItem[] => {
    const saved = readArray<FaqItem>(KEYS.faqs, defaultFaqs);
    return [...saved].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  },
  saveFaqs: (items: FaqItem[]) =>
    writeValue(
      'faqs',
      items.map((item, idx) => ({ ...item, order: idx + 1 }))
    ),
  resetFaqs: () => removeKey(KEYS.faqs, defaultFaqs),

  getSystemNotices: (): SystemNoticeItem[] =>
    readArray<SystemNoticeItem>(KEYS.systemNotices, defaultSystemNotices),
  saveSystemNotices: (items: SystemNoticeItem[]) => writeValue('systemNotices', items),
  resetSystemNotices: () => removeKey(KEYS.systemNotices, defaultSystemNotices),

  getChangelogEntries: (): ChangelogEntry[] =>
    readArray<ChangelogEntry>(KEYS.changelogEntries, defaultChangelogEntries),
  saveChangelogEntries: (items: ChangelogEntry[]) => writeValue('changelogEntries', items),
  resetChangelogEntries: () => removeKey(KEYS.changelogEntries, defaultChangelogEntries),

  getNotificationCenterConfig: (): NotificationCenterConfig => {
    const saved = readObject<Partial<NotificationCenterConfig>>(
      KEYS.notificationCenter,
      defaultNotificationCenterConfig
    );
    const clampMax = (v: unknown, fallback: number) => {
      const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback;
      return Math.max(0, Math.min(5, n));
    };
    return {
      ...defaultNotificationCenterConfig,
      ...saved,
      enabled:
        typeof saved.enabled === 'boolean'
          ? saved.enabled
          : defaultNotificationCenterConfig.enabled,
      headerTitle:
        typeof saved.headerTitle === 'string' && saved.headerTitle.trim()
          ? saved.headerTitle
          : defaultNotificationCenterConfig.headerTitle,
      headerTitleEn:
        typeof saved.headerTitleEn === 'string' && saved.headerTitleEn.trim()
          ? saved.headerTitleEn
          : defaultNotificationCenterConfig.headerTitleEn,
      showTodayUpdates:
        typeof saved.showTodayUpdates === 'boolean'
          ? saved.showTodayUpdates
          : defaultNotificationCenterConfig.showTodayUpdates,
      maxTodayUpdates: clampMax(
        saved.maxTodayUpdates,
        defaultNotificationCenterConfig.maxTodayUpdates
      ),
      showSchedules:
        typeof saved.showSchedules === 'boolean'
          ? saved.showSchedules
          : defaultNotificationCenterConfig.showSchedules,
      maxSchedules: clampMax(
        saved.maxSchedules,
        defaultNotificationCenterConfig.maxSchedules
      ),
      showNews:
        typeof saved.showNews === 'boolean'
          ? saved.showNews
          : defaultNotificationCenterConfig.showNews,
      maxNews: clampMax(saved.maxNews, defaultNotificationCenterConfig.maxNews),
      showSystemNotices:
        typeof saved.showSystemNotices === 'boolean'
          ? saved.showSystemNotices
          : defaultNotificationCenterConfig.showSystemNotices,
      maxSystemNotices: clampMax(
        saved.maxSystemNotices,
        defaultNotificationCenterConfig.maxSystemNotices
      ),
      excludedAutoIds: Array.isArray(saved.excludedAutoIds)
        ? saved.excludedAutoIds.filter((id): id is string => typeof id === 'string')
        : [],
      customItems: Array.isArray(saved.customItems)
        ? saved.customItems.filter((item) => Boolean(item && typeof item === 'object' && item.id))
        : [],
      autoOverrides:
        saved.autoOverrides &&
        typeof saved.autoOverrides === 'object' &&
        !Array.isArray(saved.autoOverrides)
          ? (saved.autoOverrides as NotificationCenterConfig['autoOverrides'])
          : {},
      lastUpdatedOverride:
        typeof saved.lastUpdatedOverride === 'string' ? saved.lastUpdatedOverride : '',
    };
  },
  saveNotificationCenterConfig: (config: NotificationCenterConfig) =>
    writeValue('notificationCenter', config),
  resetNotificationCenterConfig: () =>
    removeKey(KEYS.notificationCenter, defaultNotificationCenterConfig),

  getCmsTranslations: (): CmsTranslationsMap => {
    if (isAdminPreviewRuntime()) {
      const drafts = readLiveDraftMap();
      if ('cmsTranslations' in drafts && drafts.cmsTranslations && typeof drafts.cmsTranslations === 'object') {
        return drafts.cmsTranslations as CmsTranslationsMap;
      }
    }
    if (cachedCmsTranslations !== null) return cachedCmsTranslations;
    cachedCmsTranslations = readObject<CmsTranslationsMap>(KEYS.cmsTranslations, {});
    return cachedCmsTranslations;
  },
  saveCmsTranslations: (map: CmsTranslationsMap) =>
    writeValue('cmsTranslations', map),
  resetCmsTranslations: () => removeKey(KEYS.cmsTranslations, {}),

  isRealtimeConnected(): boolean {
    return realtimeSseConnected;
  },

  subscribeRealtimeSync(): () => void {
    let es: EventSource | null = null;
    let pollTimer: number | null = null;
    let startTimer: number | null = null;
    let sseOpenTimer: number | null = null;
    let loadListener: (() => void) | null = null;
    let lastKnownUpdatedAt = 0;
    let lastHeartbeatAt = 0;
    let consecutiveErrors = 0;
    let backendDisabled = false;
    let sseOpenAttempted = false;
    let sseDisabled = false;

    const triggerHydrate = () => {
      void cmsStore.hydrateFromServer({ force: true });
    };

    const clearSseOpenTimer = () => {
      if (sseOpenTimer !== null) {
        window.clearTimeout(sseOpenTimer);
        sseOpenTimer = null;
      }
    };

    const closeSse = () => {
      clearSseOpenTimer();
      realtimeSseConnected = false;
      try {
        es?.close();
      } catch {
        // Ignore
      }
      es = null;
      sseOpenAttempted = false;
    };

    const stopRealtime = () => {
      backendDisabled = true;
      closeSse();
      if (loadListener) {
        window.removeEventListener('load', loadListener);
        loadListener = null;
      }
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
        startTimer = null;
      }
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pagehide', closeSse);
    };

    const openSseStream = () => {
      if (sseDisabled || sseOpenAttempted || es || backendDisabled || typeof EventSource === 'undefined') return;
      if (document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      sseOpenAttempted = true;
      try {
        es = new EventSource('/backend/cms/stream');
        clearSseOpenTimer();
        // If a reverse proxy buffers SSE or hangs open without emitting 'open' within 5s,
        // close SSE cleanly and stay on lightweight version polling.
        sseOpenTimer = window.setTimeout(() => {
          sseOpenTimer = null;
          if (!realtimeSseConnected && !backendDisabled) {
            sseDisabled = true;
            closeSse();
          }
        }, 5000);
        es.addEventListener('open', () => {
          clearSseOpenTimer();
          consecutiveErrors = 0;
          realtimeSseConnected = true;
        });
        es.addEventListener('cms_updated', () => {
          clearSseOpenTimer();
          consecutiveErrors = 0;
          realtimeSseConnected = true;
          triggerHydrate();
        });
        es.onerror = () => {
          clearSseOpenTimer();
          realtimeSseConnected = false;
          consecutiveErrors += 1;
          if (consecutiveErrors >= 2) {
            sseDisabled = true;
            closeSse();
          }
        };
      } catch {
        closeSse();
      }
    };

    const checkVersionHeartbeat = async (forceCheck = false) => {
      if (document.visibilityState !== 'visible' || backendDisabled) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!forceCheck && realtimeSseConnected) return;
      const now = Date.now();
      if (!forceCheck && now - lastHeartbeatAt < 6_000) return;
      lastHeartbeatAt = now;
      try {
        const res = await fetch('/backend/cms/version', {
          cache: 'no-cache',
          signal:
            typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
              ? AbortSignal.timeout(5000)
              : undefined,
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.status === 404 || !contentType.includes('application/json')) {
          stopRealtime();
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { _updatedAt?: number; updatedAt?: number };
        const ts = typeof data._updatedAt === 'number' ? data._updatedAt : data.updatedAt;
        if (typeof ts === 'number' && ts > 0 && ts !== lastKnownUpdatedAt) {
          lastKnownUpdatedAt = ts;
          triggerHydrate();
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const onVisibilityChange = () => {
      if (backendDisabled) return;
      if (document.visibilityState === 'hidden') {
        closeSse();
        return;
      }
      if (document.visibilityState === 'visible') {
        consecutiveErrors = 0;
        const wasConnected = realtimeSseConnected;
        openSseStream();
        if (!wasConnected) {
          void checkVersionHeartbeat(true);
        }
      }
    };

    const onOnline = () => {
      if (backendDisabled) return;
      consecutiveErrors = 0;
      sseDisabled = false;
      openSseStream();
      void cmsStore.flushServerSync();
      void checkVersionHeartbeat(true);
    };

    const probeAndConnect = async () => {
      if (backendDisabled) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const savedTs = readSavedServerUpdatedAt();
      lastKnownUpdatedAt = savedTs;
      try {
        const res = await fetch('/backend/cms/version', {
          cache: 'no-cache',
          signal:
            typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
              ? AbortSignal.timeout(5000)
              : undefined,
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          stopRealtime();
          return;
        }
        const data = (await res.json()) as { _updatedAt?: number; updatedAt?: number };
        const ts = typeof data._updatedAt === 'number' ? data._updatedAt : data.updatedAt;
        if (typeof ts === 'number' && ts > 0) {
          if (savedTs > 0 && ts !== savedTs) {
            triggerHydrate();
          }
          lastKnownUpdatedAt = ts;
          lastHeartbeatAt = Date.now();
        }
      } catch {
        stopRealtime();
        return;
      }

      if (backendDisabled) return;

      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('online', onOnline);
      window.addEventListener('pagehide', closeSse);
      openSseStream();

      // Fallback polling only runs when SSE stream is unavailable/disconnected
      pollTimer = window.setInterval(() => {
        if (!realtimeSseConnected) {
          void checkVersionHeartbeat(false);
        }
      }, 10_000);
    };

    const scheduleAfterLoad = () => {
      if (backendDisabled) return;
      startTimer = window.setTimeout(() => {
        startTimer = null;
        void probeAndConnect();
      }, 1200);
    };

    if (document.readyState === 'complete') {
      scheduleAfterLoad();
    } else {
      loadListener = () => {
        loadListener = null;
        scheduleAfterLoad();
      };
      window.addEventListener('load', loadListener, { once: true });
    }

    return () => {
      stopRealtime();
    };
  },

  getLastUpdatedTimestamp(): number | null {
    const meta = readLocalMeta();
    let maxTs = 0;
    for (const val of Object.values(meta)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > maxTs) {
        maxTs = val;
      }
    }
    return maxTs > 0 ? maxTs : null;
  },

  // Reset entire CMS back to built-in defaults
  resetAll() {
    invalidateTranslationsCache();
    Object.values(KEYS).forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    });
    window.dispatchEvent(new Event('pfd-cms-updated'));
  },
};

export function lookupCmsCustomTranslation(sourceText: string, lang: string): string | null {
  if (!sourceText || !lang || lang === 'th') return null;
  const trimmed = sourceText.trim();
  if (!trimmed) return null;
  const map = cmsStore.getCmsTranslations();
  const langMap = map?.[lang];
  if (!langMap || typeof langMap !== 'object') return null;
  const hit = langMap[trimmed];
  return typeof hit === 'string' && hit.trim() ? hit.trim() : null;
}
