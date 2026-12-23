import PocketBase from 'pocketbase';
import {
  DEFAULT_BLOG_ADMINS,
  DEFAULT_BLOG_ARTICLES,
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_BLOG_LOGS,
  DEFAULT_BLOG_SETTINGS,
} from './seedData';
import type {
  BlogActivityLog,
  BlogAdminUser,
  BlogArticle,
  BlogBackupPayload,
  BlogCategory,
  BlogLang,
  BlogSiteSettings,
  BlogTranslatedContent,
  BlogVisibilityState,
} from './types';

const STORAGE_KEYS = {
  articles: 'pfd_blogtest_articles_v6',
  categories: 'pfd_blogtest_categories_v6',
  settings: 'pfd_blogtest_settings_v6',
  visibility: 'pfd_blogtest_visibility_v6',
  logs: 'pfd_blogtest_logs_v6',
  admins: 'pfd_blogtest_admins_v2',
  lang: 'pfd_lang',
  media: 'pfd_blogtest_media_v1',
  translationCache: 'pfd_blogtest_i18n_cache_v6',
  session: 'pfd_blogtest_admin_session_v1',
};

export interface StoredMediaAsset {
  id: string;
  hash: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

export interface BlogStoreSnapshot {
  articles: BlogArticle[];
  categories: BlogCategory[];
  settings: BlogSiteSettings;
  visibility: BlogVisibilityState;
  logs: BlogActivityLog[];
  admins: BlogAdminUser[];
  media: StoredMediaAsset[];
  backendMode: 'pocketbase' | 'local';
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function resolvePocketBaseUrl(): string {
  const dedicatedUrl = (import.meta.env.VITE_BLOGTEST_POCKETBASE_URL as string | undefined)?.trim();
  if (dedicatedUrl) return dedicatedUrl;
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  // Never probe PocketBase on local preview proxy hosts unless explicitly configured
  if (host.includes('ais-dev-') || host.includes('ais-pre-') || host === 'localhost' || host === '127.0.0.1') {
    return '';
  }
  const envUrl = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim();
  if (envUrl) return envUrl;
  return window.location.origin;
}

let pbSingleton: PocketBase | null | undefined;
export function getBlogPocketBase(): PocketBase | null {
  if (pbSingleton !== undefined) return pbSingleton;
  const url = resolvePocketBaseUrl();
  if (!url) {
    pbSingleton = null;
    return null;
  }
  try {
    const client = new PocketBase(url);
    client.autoCancellation(false);
    pbSingleton = client;
    return client;
  } catch {
    pbSingleton = null;
    return null;
  }
}

export async function withColdStartRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i === maxRetries) break;
      await new Promise((r) => window.setTimeout(r, 450 * (i + 1)));
    }
  }
  throw lastErr;
}

export function loadLocalStoreSnapshot(): BlogStoreSnapshot {
  const articles = safeReadJson<BlogArticle[]>(STORAGE_KEYS.articles, DEFAULT_BLOG_ARTICLES);
  const categories = safeReadJson<BlogCategory[]>(STORAGE_KEYS.categories, DEFAULT_BLOG_CATEGORIES);
  const settings = {
    ...DEFAULT_BLOG_SETTINGS,
    ...safeReadJson<Partial<BlogSiteSettings>>(STORAGE_KEYS.settings, {}),
  };
  const visibility = safeReadJson<BlogVisibilityState>(STORAGE_KEYS.visibility, {
    hiddenIds: [],
    deletedIds: [],
  });
  const logs = safeReadJson<BlogActivityLog[]>(STORAGE_KEYS.logs, DEFAULT_BLOG_LOGS);
  const admins = safeReadJson<BlogAdminUser[]>(STORAGE_KEYS.admins, DEFAULT_BLOG_ADMINS);
  const media = safeReadJson<StoredMediaAsset[]>(STORAGE_KEYS.media, []);

  return {
    articles: Array.isArray(articles) && articles.length > 0 ? articles : DEFAULT_BLOG_ARTICLES,
    categories: Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_BLOG_CATEGORIES,
    settings,
    visibility: {
      hiddenIds: Array.isArray(visibility?.hiddenIds) ? visibility.hiddenIds : [],
      deletedIds: Array.isArray(visibility?.deletedIds) ? visibility.deletedIds : [],
    },
    logs: Array.isArray(logs) ? logs : DEFAULT_BLOG_LOGS,
    admins: Array.isArray(admins) && admins.length > 0 ? admins : DEFAULT_BLOG_ADMINS,
    media: Array.isArray(media) ? media : [],
    backendMode: 'local',
  };
}

export async function hydrateBlogStore(): Promise<BlogStoreSnapshot> {
  const local = loadLocalStoreSnapshot();
  const pb = getBlogPocketBase();
  if (!pb) return local;

  try {
    const [articlesRes, settingsRes] = await withColdStartRetry(async () => {
      const a = await pb.collection('articles').getFullList({ sort: '-date' });
      const s = await pb.collection('site_settings').getFullList();
      return [a, s] as const;
    }, 1);

    const mappedArticles: BlogArticle[] = articlesRes.map((r) => {
      const rec = r as unknown as Record<string, unknown>;
      return {
        id: String(rec.id || ''),
        slug: String(rec.slug || rec.id || ''),
        title: String(rec.title || 'Untitled'),
        titleEn: typeof rec.titleEn === 'string' ? rec.titleEn : undefined,
        excerpt: String(rec.excerpt || ''),
        body: String(rec.body || ''),
        category: String(rec.category || 'THE LATEST'),
        section: (rec.section as BlogArticle['section']) || 'latest',
        author: String(rec.author || 'Editorial Desk'),
        date: String(rec.date || new Date().toISOString().slice(0, 10)),
        readTime: String(rec.readTime || '4 นาที'),
        imageUrl: String(rec.imageUrl || ''),
        tags: Array.isArray(rec.tags) ? rec.tags.map(String) : [],
        originalLyrics: typeof rec.originalLyrics === 'string' ? rec.originalLyrics : undefined,
        thaiLyrics: typeof rec.thaiLyrics === 'string' ? rec.thaiLyrics : undefined,
        status: rec.status === 'draft' ? 'draft' : 'published',
        featured: Boolean(rec.featured),
        updatedAt: String(rec.updated || new Date().toISOString()),
      };
    });

    const mainSettingsRecord = settingsRes.find((r) => (r as unknown as Record<string, unknown>).key === 'main') as
      | Record<string, unknown>
      | undefined;
    const visRecord = settingsRes.find(
      (r) => (r as unknown as Record<string, unknown>).key === 'content_visibility'
    ) as Record<string, unknown> | undefined;

    const mergedSettings = mainSettingsRecord?.value
      ? { ...local.settings, ...(mainSettingsRecord.value as Partial<BlogSiteSettings>) }
      : local.settings;

    const mergedVisibility = visRecord?.value
      ? (visRecord.value as BlogVisibilityState)
      : local.visibility;

    return {
      ...local,
      articles: mappedArticles.length > 0 ? mappedArticles : local.articles,
      settings: mergedSettings,
      visibility: {
        hiddenIds: Array.isArray(mergedVisibility?.hiddenIds) ? mergedVisibility.hiddenIds : [],
        deletedIds: Array.isArray(mergedVisibility?.deletedIds) ? mergedVisibility.deletedIds : [],
      },
      backendMode: 'pocketbase',
    };
  } catch {
    return local;
  }
}

export function persistArticles(articles: BlogArticle[]): boolean {
  return safeWriteJson(STORAGE_KEYS.articles, articles);
}

export function persistCategories(categories: BlogCategory[]): boolean {
  return safeWriteJson(STORAGE_KEYS.categories, categories);
}

export function persistSettings(settings: BlogSiteSettings): boolean {
  return safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function persistVisibility(visibility: BlogVisibilityState): boolean {
  return safeWriteJson(STORAGE_KEYS.visibility, visibility);
}

export function persistLogs(logs: BlogActivityLog[]): boolean {
  return safeWriteJson(STORAGE_KEYS.logs, logs.slice(0, 120));
}

export function persistMedia(media: StoredMediaAsset[]): boolean {
  return safeWriteJson(STORAGE_KEYS.media, media.slice(0, 24));
}

export function getSavedBlogLang(): BlogLang {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.lang);
    if (val === 'th' || val === 'en' || val === 'zh' || val === 'ja' || val === 'ko') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'th';
}

export function saveBlogLang(lang: BlogLang): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.lang, lang);
  } catch {
    // ignore
  }
}

export function getSavedAdminSession(): BlogAdminUser | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw) as BlogAdminUser;
  } catch {
    return null;
  }
}

export function saveAdminSession(user: BlogAdminUser | null): void {
  try {
    if (!user) {
      window.sessionStorage.removeItem(STORAGE_KEYS.session);
    } else {
      window.sessionStorage.setItem(STORAGE_KEYS.session, JSON.stringify(user));
    }
  } catch {
    // ignore
  }
}

export function createActivityLog(
  action: BlogActivityLog['action'],
  targetType: BlogActivityLog['targetType'],
  targetId: string,
  targetTitle: string,
  actor = 'Editorial Desk',
  snapshot?: unknown
): BlogActivityLog {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    action,
    targetType,
    targetId,
    targetTitle,
    actor,
    timestamp: new Date().toISOString(),
    snapshot,
  };
}

export function buildCmsBackupPayload(snapshot: BlogStoreSnapshot): BlogBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    source: 'prize-for-dice-blog-test',
    articles: snapshot.articles,
    categories: snapshot.categories,
    settings: snapshot.settings,
    visibility: snapshot.visibility,
    logs: snapshot.logs,
  };
}

export function parseCmsBackupPayload(rawJson: string): BlogBackupPayload {
  const parsed = JSON.parse(rawJson) as Partial<BlogBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.articles)) {
    throw new Error('ไฟล์สำรองไม่ถูกต้อง: ไม่พบรายการบทความ (articles)');
  }
  return {
    version: Number(parsed.version) || 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    source: 'prize-for-dice-blog-test',
    articles: parsed.articles,
    categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_BLOG_CATEGORIES,
    settings: { ...DEFAULT_BLOG_SETTINGS, ...(parsed.settings || {}) },
    visibility: {
      hiddenIds: Array.isArray(parsed.visibility?.hiddenIds) ? parsed.visibility.hiddenIds : [],
      deletedIds: Array.isArray(parsed.visibility?.deletedIds) ? parsed.visibility.deletedIds : [],
    },
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
  };
}

export function saveDraftAutosave(articleId: string, draft: Partial<BlogArticle>): void {
  try {
    window.localStorage.setItem(`pfd_unsaved_draft_v1:${articleId || 'new'}`, JSON.stringify(draft));
  } catch {
    // ignore quota issues
  }
}

export function readDraftAutosave(articleId: string): Partial<BlogArticle> | null {
  try {
    const raw = window.localStorage.getItem(`pfd_unsaved_draft_v1:${articleId || 'new'}`);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<BlogArticle>;
  } catch {
    return null;
  }
}

export function clearDraftAutosave(articleId: string): void {
  try {
    window.localStorage.removeItem(`pfd_unsaved_draft_v1:${articleId || 'new'}`);
  } catch {
    // ignore
  }
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fallback-${buffer.byteLength}-${Date.now()}`;
}

export async function optimizeAndStoreImage(
  file: File,
  existingMedia: StoredMediaAsset[]
): Promise<{ asset: StoredMediaAsset; deduplicated: boolean }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพเท่านั้น (JPG, PNG, WebP, GIF)');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('ขนาดไฟล์ต้องไม่เกิน 12MB');
  }

  const rawBuffer = await file.arrayBuffer();
  const hash = await sha256Hex(rawBuffer);
  const existing = existingMedia.find((m) => m.hash === hash);
  if (existing) {
    return { asset: existing, deduplicated: true };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้'));
      el.src = objectUrl;
    });

    const maxEdge = 1600;
    let targetW = img.naturalWidth || 1200;
    let targetH = img.naturalHeight || 800;
    if (targetW > maxEdge || targetH > maxEdge) {
      const ratio = Math.min(maxEdge / targetW, maxEdge / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('ไม่สามารถประมวลผลรูปภาพในเบราว์เซอร์นี้ได้');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/webp', 0.84);
    const asset: StoredMediaAsset = {
      id: `media-${Date.now()}`,
      hash,
      name: file.name.replace(/\.[^.]+$/, '.webp'),
      dataUrl,
      width: targetW,
      height: targetH,
      sizeBytes: Math.round((dataUrl.length * 3) / 4),
      createdAt: new Date().toISOString(),
    };
    return { asset, deduplicated: false };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function getCachedArticleTranslation(
  articleId: string,
  lang: BlogLang,
  updatedAt: string
): BlogTranslatedContent | null {
  try {
    const cache = safeReadJson<Record<string, BlogTranslatedContent>>(STORAGE_KEYS.translationCache, {});
    const key = `${articleId}:${lang}:${updatedAt}`;
    return cache[key] || null;
  } catch {
    return null;
  }
}

export async function translateArticleViaServer(
  article: BlogArticle,
  targetLang: BlogLang
): Promise<BlogTranslatedContent> {
  if (targetLang === 'th') {
    return {
      title: article.title,
      excerpt: article.excerpt,
      body: article.body,
      translatedAt: new Date().toISOString(),
    };
  }

  const cached = getCachedArticleTranslation(article.id, targetLang, article.updatedAt);
  if (cached) return cached;

  const res = await fetch('/backend/blog-test/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetLang,
      title: article.title,
      excerpt: article.excerpt,
      body: article.body,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    title?: string;
    excerpt?: string;
    body?: string;
    message?: string;
    error?: string;
  };

  if (!res.ok || !data.ok) {
    throw new Error(data.message || data.error || 'ไม่สามารถแปลภาษาได้ในขณะนี้');
  }

  const translated: BlogTranslatedContent = {
    title: data.title || article.title,
    excerpt: data.excerpt || article.excerpt,
    body: data.body || article.body,
    translatedAt: new Date().toISOString(),
  };

  const cache = safeReadJson<Record<string, BlogTranslatedContent>>(STORAGE_KEYS.translationCache, {});
  cache[`${article.id}:${targetLang}:${article.updatedAt}`] = translated;
  safeWriteJson(STORAGE_KEYS.translationCache, cache);
  return translated;
}
