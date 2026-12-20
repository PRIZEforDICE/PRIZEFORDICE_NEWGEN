import type { DiceTubeLang, HistoryEntry } from './types';

const KEYS = {
  lang: 'dicetube:lang',
  theme: 'dicetube:theme',
  sidebarCollapsed: 'dicetube:sidebar_collapsed',
  history: 'dicetube:history',
  watchLater: 'dicetube:watch_later',
  liked: 'dicetube:liked',
  disliked: 'dicetube:disliked',
} as const;

const MAX_HISTORY = 200;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredLang(): DiceTubeLang {
  try {
    const raw = window.localStorage.getItem(KEYS.lang);
    const valid: DiceTubeLang[] = ['th', 'en', 'zh', 'ja', 'ko', 'id', 'vi', 'ms'];
    if (raw && valid.includes(raw as DiceTubeLang)) return raw as DiceTubeLang;
  } catch {
    // Ignore
  }
  return 'th';
}

export function setStoredLang(lang: DiceTubeLang): void {
  try {
    window.localStorage.setItem(KEYS.lang, lang);
  } catch {
    // Ignore
  }
}

export function getStoredTheme(): 'light' | 'dark' {
  try {
    const raw = window.localStorage.getItem(KEYS.theme);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {
    // Ignore
  }
  return 'light';
}

export function setStoredTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function getStoredSidebarCollapsed(): boolean {
  return readJson<boolean>(KEYS.sidebarCollapsed, false);
}

export function setStoredSidebarCollapsed(collapsed: boolean): void {
  writeJson(KEYS.sidebarCollapsed, collapsed);
}

export function getWatchHistory(): HistoryEntry[] {
  const list = readJson<HistoryEntry[]>(KEYS.history, []);
  return Array.isArray(list) ? list : [];
}

export function recordWatchHistory(videoId: string): HistoryEntry[] {
  const prev = getWatchHistory().filter((entry) => entry.id !== videoId);
  const next: HistoryEntry[] = [{ id: videoId, watchedAt: Date.now() }, ...prev].slice(
    0,
    MAX_HISTORY
  );
  writeJson(KEYS.history, next);
  return next;
}

export function clearWatchHistory(): HistoryEntry[] {
  writeJson(KEYS.history, []);
  return [];
}

export function getWatchLaterIds(): string[] {
  const list = readJson<string[]>(KEYS.watchLater, []);
  return Array.isArray(list) ? list : [];
}

export function toggleWatchLaterId(videoId: string): string[] {
  const prev = getWatchLaterIds();
  const next = prev.includes(videoId)
    ? prev.filter((id) => id !== videoId)
    : [videoId, ...prev];
  writeJson(KEYS.watchLater, next);
  return next;
}

export function getLikedIds(): string[] {
  const list = readJson<string[]>(KEYS.liked, []);
  return Array.isArray(list) ? list : [];
}

export function getDislikedIds(): string[] {
  const list = readJson<string[]>(KEYS.disliked, []);
  return Array.isArray(list) ? list : [];
}

export function toggleLikeVideo(videoId: string): { liked: string[]; disliked: string[] } {
  const prevLiked = getLikedIds();
  const prevDisliked = getDislikedIds();
  const isLiked = prevLiked.includes(videoId);
  const liked = isLiked ? prevLiked.filter((id) => id !== videoId) : [videoId, ...prevLiked];
  const disliked = prevDisliked.filter((id) => id !== videoId);
  writeJson(KEYS.liked, liked);
  writeJson(KEYS.disliked, disliked);
  return { liked, disliked };
}

export function toggleDislikeVideo(videoId: string): { liked: string[]; disliked: string[] } {
  const prevLiked = getLikedIds();
  const prevDisliked = getDislikedIds();
  const isDisliked = prevDisliked.includes(videoId);
  const disliked = isDisliked
    ? prevDisliked.filter((id) => id !== videoId)
    : [videoId, ...prevDisliked];
  const liked = prevLiked.filter((id) => id !== videoId);
  writeJson(KEYS.liked, liked);
  writeJson(KEYS.disliked, disliked);
  return { liked, disliked };
}
