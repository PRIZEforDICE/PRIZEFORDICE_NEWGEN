import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import zlib from 'zlib';

const gzipAsync = promisify(zlib.gzip);
const brotliAsync = promisify(zlib.brotliCompress);

function canonicalThumb(id: string, kind: 'mqdefault' | 'hqdefault'): string {
  return `https://i.ytimg.com/vi/${id}/${kind}.jpg`;
}

export const DICE_SONRAY_CHANNEL_ID = 'UCxmo74UP2OUMJehxTkV3Gvw';
export const TADA_LABELS_CHANNEL_ID = 'UChvk1ez0-qeKEn12-CYxrzQ';
const DICE_SONRAY_UPLOADS = 'UUxmo74UP2OUMJehxTkV3Gvw';
const TADA_LABELS_UPLOADS = 'UUhvk1ez0-qeKEn12-CYxrzQ';

const CACHE_VERSION = 3;

export type DiceTubeVideoType = 'video' | 'short' | 'live';

export type DiceTubeCategoryKey =
  | 'all'
  | 'mv_reaction'
  | 'studio'
  | 'album_diceary'
  | 'year_one'
  | 'stage'
  | 'dance'
  | 'vlog'
  | 'documentary'
  | 'behind'
  | 'playlist'
  | 'variety'
  | 'live'
  | 'shorts';

export interface DiceTubeVideo {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  channelHandle: string;
  publishedAt: string;
  publishedTimeText?: string;
  thumbnail: string;
  thumbnailHigh: string;
  durationSec: number;
  durationText: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  type: DiceTubeVideoType;
  category: DiceTubeCategoryKey;
  url: string;
  isLiveNow?: boolean;
  sortOrderIndex?: number;
}

export interface DiceTubeChannelStats {
  total: number;
  videos: number;
  shorts: number;
  lives: number;
  oldestYear?: number | null;
}

export interface DiceTubeChannelInfo {
  id: string;
  title: string;
  handle: string;
  description: string;
  avatar: string;
  banner: string;
  subscriberCount: number;
  viewCount: number;
  youtubeUrl: string;
  secondaryChannel: {
    id: string;
    title: string;
    handle: string;
    youtubeUrl: string;
  };
}

export interface DiceTubeChannelPayload {
  ok: boolean;
  source: 'youtube-api' | 'public-fallback' | 'cache';
  fetchedAt: string;
  channel: DiceTubeChannelInfo;
  stats: DiceTubeChannelStats;
  videos: DiceTubeVideo[];
  warning?: string | null;
}

interface StoredCache {
  version?: number;
  fetchedAtMs: number;
  source: 'youtube-api' | 'public-fallback';
  channel: DiceTubeChannelInfo;
  videos: DiceTubeVideo[];
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 20 * 1000;
const AUTO_POLL_INTERVAL_MS = 10 * 60 * 1000;
const SSE_PING_INTERVAL_MS = 25 * 1000;
const DEFAULT_DICE_AVATAR =
  'https://prizefordice.com/api/files/pbc_4100000008/kjogvzaaksvky2l/70a3b3a5_ffc0_45a9_93bd_d0d6a72cd7d1_5r6ezr5j3v.webp';
const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function createDefaultChannelInfo(): DiceTubeChannelInfo {
  return {
    id: DICE_SONRAY_CHANNEL_ID,
    title: 'DICE',
    handle: '@dice.sonray & @tadalabels',
    description:
      'คลังรวมวิดีโอ MV เบื้องหลัง VLOG ไลฟ์สด และ Shorts ทั้งหมดของวง DICE (SONRAY MUSIC) ตั้งแต่อดีตจนถึงปัจจุบัน จากช่อง @dice.sonray และ @tadalabels',
    avatar: DEFAULT_DICE_AVATAR,
    banner: '',
    subscriberCount: 0,
    viewCount: 0,
    youtubeUrl: 'https://www.youtube.com/@dice.sonray',
    secondaryChannel: {
      id: TADA_LABELS_CHANNEL_ID,
      title: 'TADA LABELS',
      handle: '@tadalabels',
      youtubeUrl: 'https://www.youtube.com/@TADALABELS',
    },
  };
}

function parseIsoDurationToSec(iso?: string): number {
  if (!iso || typeof iso !== 'string') return 0;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return h * 3600 + m * 60 + s;
}

function parseDurationTextToSec(text?: string): number {
  if (!text) return 0;
  const clean = text.trim();
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

export function formatDurationSec(sec: number): string {
  if (!sec || sec <= 0) return '';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isTadaDiceVideo(title: string, description: string): boolean {
  const hay = `${title} ${description}`.toLowerCase();
  if (/\bdice(?:blue|red)?\b/i.test(title)) return true;
  if (/#dice(?:blue|red)?\b/i.test(hay)) return true;
  if (hay.includes('dice.sonray') || hay.includes('dice_sonray')) return true;
  return false;
}

export function classifyVideoType(params: {
  title: string;
  description: string;
  durationSec: number;
  hasLiveDetails?: boolean;
  isLiveNow?: boolean;
  forcedType?: DiceTubeVideoType;
}): DiceTubeVideoType {
  if (params.forcedType) return params.forcedType;
  const t = params.title.toLowerCase();
  const d = params.description.toLowerCase();
  const hasShortTag = /#shorts?\b|\bshorts\b/.test(`${t} ${d}`);
  const isOfficialMvOrTeaser =
    /official\s*(mv|music\s*video|audio|teaser|trailer)|lyric\s*video/.test(t);

  if (params.isLiveNow) return 'live';
  if (params.hasLiveDetails && !isOfficialMvOrTeaser && params.durationSec > 180) {
    return 'live';
  }
  if (
    /\b(live\s*stream|youtube\s*live|ig\s*live|weverse\s*live|live\s*replay)\b/.test(t) ||
    (t.includes('ไลฟ์') && params.durationSec > 300)
  ) {
    return 'live';
  }
  if (hasShortTag && params.durationSec <= 185 && !isOfficialMvOrTeaser) {
    return 'short';
  }
  if (params.durationSec > 0 && params.durationSec <= 61 && !isOfficialMvOrTeaser) {
    return 'short';
  }
  return 'video';
}

export function classifyVideoCategory(params: {
  title: string;
  description: string;
  type: DiceTubeVideoType;
}): DiceTubeCategoryKey {
  if (params.type === 'live') return 'live';
  if (params.type === 'short') return 'shorts';

  const t = params.title.toLowerCase();
  const hay = `${t} ${params.description.toLowerCase().slice(0, 260)}`;

  if (t.includes('diceary')) return 'album_diceary';
  if (t.includes('year one') || t.includes('yearone') || t.includes('dice year one')) {
    return 'year_one';
  }
  if (t.includes('documentary') || t.includes('สารคดี')) return 'documentary';
  if (t.includes('dice playlist') || t.includes('playlist')) return 'playlist';
  if (
    t.includes('dance practice') ||
    t.includes('choreography') ||
    t.includes('mirror') ||
    t.includes('rehearsal') ||
    t.includes('ซ้อมเต้น') ||
    t.includes('challenge')
  ) {
    return 'dance';
  }
  if (t.includes('studio') || t.includes('recording') || t.includes('ห้องอัด') || t.includes('rec.')) {
    return 'studio';
  }
  if (t.includes('vlog') || t.includes('travel') || t.includes('trip') || t.includes('เที่ยว')) {
    return 'vlog';
  }
  if (
    t.includes('behind') ||
    t.includes('bts') ||
    t.includes('making of') ||
    t.includes('เบื้องหลัง')
  ) {
    return 'behind';
  }
  if (
    t.includes('reaction') ||
    t.includes('react') ||
    t.includes('official mv') ||
    t.includes('official music video') ||
    t.includes('mv teaser') ||
    t.includes('visualizer') ||
    t.includes('lyric video') ||
    t.includes('official audio')
  ) {
    return 'mv_reaction';
  }
  if (
    t.includes('stage') ||
    t.includes('concert') ||
    t.includes('fancon') ||
    t.includes('showcase') ||
    t.includes('performance') ||
    t.includes('live session') ||
    t.includes('festival') ||
    t.includes('คอนเสิร์ต')
  ) {
    return 'stage';
  }
  if (
    t.includes('dice to meet you') ||
    t.includes('rolling of the dice') ||
    t.includes('special') ||
    t.includes('game') ||
    t.includes('variety') ||
    t.includes('halloween') ||
    t.includes('บ้านผีสิง') ||
    t.includes('mukbang') ||
    t.includes('eat') ||
    hay.includes('วาไรตี้')
  ) {
    return 'variety';
  }
  if (t.includes('mv') || t.includes('teaser')) return 'mv_reaction';
  return 'variety';
}

function buildStats(videos: DiceTubeVideo[]): DiceTubeChannelStats {
  let v = 0;
  let s = 0;
  let l = 0;
  let oldestYear: number | null = null;
  for (const item of videos) {
    if (item.type === 'short') s += 1;
    else if (item.type === 'live') l += 1;
    else v += 1;
    const ms = new Date(item.publishedAt).getTime();
    if (Number.isFinite(ms) && ms > 946684800000) {
      const y = new Date(ms).getFullYear();
      if (oldestYear === null || y < oldestYear) oldestYear = y;
    }
  }
  return { total: videos.length, videos: v, shorts: s, lives: l, oldestYear };
}

function extractText(obj: any): string {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  if (typeof obj.content === 'string') return obj.content;
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs.map((r: any) => r?.text || '').join('');
  }
  return '';
}

function parseApproxViews(text?: string): number {
  if (!text) return 0;
  const clean = text.replace(/,/g, '').replace(/views?/gi, '').trim().toLowerCase();
  const numMatch = clean.match(/(\d+(?:\.\d+)?)\s*([kmb])?/);
  if (!numMatch) return 0;
  const base = Number(numMatch[1]);
  if (!Number.isFinite(base)) return 0;
  const suffix = numMatch[2];
  if (suffix === 'b') return Math.round(base * 1_000_000_000);
  if (suffix === 'm') return Math.round(base * 1_000_000);
  if (suffix === 'k') return Math.round(base * 1_000);
  return Math.round(base);
}

/**
 * Supports both full ("2 months ago", "Streamed 1 year ago")
 * and compact lockupViewModel ("1d ago", "3w ago", "2mo ago", "1y ago").
 */
function parseRelativeAgeToIso(text?: string, tieBreakerOffsetMs = 0): string {
  const now = Date.now();
  if (!text) {
    return new Date(Math.max(0, now - tieBreakerOffsetMs)).toISOString();
  }
  const clean = text.toLowerCase().trim();
  const longMatch = clean.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?/);
  const shortMatch = !longMatch ? clean.match(/(\d+)\s*(s|m|h|d|w|mo|y)\s*ago\b/) : null;
  const mult: Record<string, number> = {
    second: 1000,
    s: 1000,
    minute: 60_000,
    m: 60_000,
    hour: 3_600_000,
    h: 3_600_000,
    day: 86_400_000,
    d: 86_400_000,
    week: 7 * 86_400_000,
    w: 7 * 86_400_000,
    month: 30 * 86_400_000,
    mo: 30 * 86_400_000,
    year: 365 * 86_400_000,
    y: 365 * 86_400_000,
  };
  const m = longMatch || shortMatch;
  if (!m) {
    return new Date(Math.max(0, now - tieBreakerOffsetMs)).toISOString();
  }
  const val = Number(m[1]);
  const unit = m[2];
  const baseMs = now - val * (mult[unit] || 86_400_000) - tieBreakerOffsetMs;
  return new Date(Math.max(0, baseMs)).toISOString();
}

function normalizePublishedText(text?: string): string | undefined {
  if (!text) return undefined;
  const t = text.trim();
  if (!t) return undefined;
  return t;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractYtInitialData(html: string): any | null {
  const markers = [
    'var ytInitialData = ',
    'window["ytInitialData"] = ',
    'ytInitialData = ',
  ];
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const start = html.indexOf('{', idx + marker.length);
    if (start === -1) continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < html.length; i += 1) {
      const ch = html[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            try {
              return JSON.parse(html.slice(start, i + 1));
            } catch {
              break;
            }
          }
        }
      }
    }
  }
  return null;
}

function extractInnertubeConfig(html: string): { apiKey: string; clientVersion: string } {
  const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
  const verMatch = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
  return {
    apiKey: keyMatch?.[1] || '',
    clientVersion: verMatch?.[1] || '2.20261217.11.00',
  };
}

function findContinuationToken(items: any[]): string | null {
  if (!Array.isArray(items)) return null;
  for (const item of items) {
    const tok =
      item?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (typeof tok === 'string' && tok.length > 0) return tok;
  }
  return null;
}

function collectRenderersFromNode(
  node: any,
  out: { video: any[]; lockup: any[]; reel: any[]; continuation: string | null },
  depth = 0
): void {
  if (!node || typeof node !== 'object' || depth > 40) return;
  if (Array.isArray(node)) {
    for (const item of node) collectRenderersFromNode(item, out, depth + 1);
    return;
  }
  if (node.videoRenderer?.videoId) {
    out.video.push(node.videoRenderer);
    return;
  }
  if (
    node.lockupViewModel?.contentId &&
    node.lockupViewModel?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO'
  ) {
    out.lockup.push(node.lockupViewModel);
    return;
  }
  if (node.reelItemRenderer?.videoId) {
    out.reel.push(node.reelItemRenderer);
    return;
  }
  if (node.shortsLockupViewModel?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId) {
    out.reel.push(node.shortsLockupViewModel);
    return;
  }
  if (
    !out.continuation &&
    node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
  ) {
    out.continuation = String(
      node.continuationItemRenderer.continuationEndpoint.continuationCommand.token
    );
  }
  for (const key of Object.keys(node)) {
    if (
      key === 'videoRenderer' ||
      key === 'lockupViewModel' ||
      key === 'reelItemRenderer' ||
      key === 'shortsLockupViewModel'
    ) {
      continue;
    }
    collectRenderersFromNode(node[key], out, depth + 1);
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept-Language': 'th-TH,th;q=0.9,en-US;q=0.8,en;q=0.7',
        'User-Agent': 'Mozilla/5.0 (compatible; PRIZEFORDICE-DICETUBE/1.0)',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url.split('?')[0]}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function postJsonWithTimeout(url: string, body: unknown, timeoutMs = 14000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': DEFAULT_UA,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, timeoutMs = 14000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': DEFAULT_UA,
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authoritative fallback check for YouTube Shorts vs regular Videos/Live.
 * YouTube responds with HTTP 200 on /shorts/<id> for genuine Shorts and
 * HTTP 303 redirect to /watch?v=<id> for regular horizontal Videos/Live streams.
 */
async function checkIsYouTubeShortUrl(id: string, timeoutMs = 5000): Promise<boolean | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://www.youtube.com/shorts/${encodeURIComponent(id)}`, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': DEFAULT_UA,
      },
    });
    if (res.status === 200) return true;
    if (res.status >= 300 && res.status < 400) return false;
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveShortChecksBounded(
  ids: string[],
  concurrency = 6
): Promise<Map<string, boolean>> {
  const results = new Map<string, boolean>();
  let cursor = 0;
  const worker = async () => {
    while (cursor < ids.length) {
      const idx = cursor;
      cursor += 1;
      const id = ids[idx];
      if (!id) continue;
      const flag = await checkIsYouTubeShortUrl(id);
      if (typeof flag === 'boolean') {
        results.set(id, flag);
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(1, ids.length)) }, () => worker())
  );
  return results;
}

async function fetchFromYouTubeApi(
  apiKey: string
): Promise<{ channel: DiceTubeChannelInfo; videos: DiceTubeVideo[] }> {
  const channelInfo = createDefaultChannelInfo();

  const chUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
  chUrl.searchParams.set('part', 'snippet,statistics,brandingSettings,contentDetails');
  chUrl.searchParams.set('id', DICE_SONRAY_CHANNEL_ID);
  chUrl.searchParams.set('key', apiKey);
  const chData = await fetchJsonWithTimeout(chUrl.toString());
  const chItem = chData?.items?.[0];
  if (chItem) {
    channelInfo.title = chItem.snippet?.title || 'DICE';
    channelInfo.description = chItem.snippet?.description || channelInfo.description;
    channelInfo.avatar =
      chItem.snippet?.thumbnails?.high?.url ||
      chItem.snippet?.thumbnails?.medium?.url ||
      chItem.snippet?.thumbnails?.default?.url ||
      channelInfo.avatar;
    channelInfo.banner = chItem.brandingSettings?.image?.bannerExternalUrl || '';
    channelInfo.subscriberCount = Number(chItem.statistics?.subscriberCount || 0);
    channelInfo.viewCount = Number(chItem.statistics?.viewCount || 0);
  }

  const collectPlaylistIds = async (
    playlistId: string,
    maxPages: number,
    filter?: (title: string, desc: string) => boolean
  ): Promise<string[]> => {
    const ids: string[] = [];
    let pageToken = '';
    for (let page = 0; page < maxPages; page += 1) {
      const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      url.searchParams.set('part', 'snippet,contentDetails');
      url.searchParams.set('playlistId', playlistId);
      url.searchParams.set('maxResults', '50');
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      url.searchParams.set('key', apiKey);
      const data = await fetchJsonWithTimeout(url.toString());
      const items = Array.isArray(data?.items) ? data.items : [];
      for (const it of items) {
        const vid = it?.contentDetails?.videoId || it?.snippet?.resourceId?.videoId;
        if (!vid || typeof vid !== 'string') continue;
        const title = String(it?.snippet?.title || '');
        const desc = String(it?.snippet?.description || '');
        if (title === 'Deleted video' || title === 'Private video') continue;
        if (!filter || filter(title, desc)) {
          ids.push(vid);
        }
      }
      pageToken = typeof data?.nextPageToken === 'string' ? data.nextPageToken : '';
      if (!pageToken || items.length === 0) break;
    }
    return ids;
  };

  const diceSuffix = DICE_SONRAY_CHANNEL_ID.slice(2);
  const tadaSuffix = TADA_LABELS_CHANNEL_ID.slice(2);

  const [
    diceVideoIds,
    diceShortIds,
    diceLiveIds,
    diceAllIds,
    tadaVideoIds,
    tadaShortIds,
    tadaLiveIds,
    tadaAllIds,
  ] = await Promise.all([
    collectPlaylistIds(`UULF${diceSuffix}`, 60).catch(() => []),
    collectPlaylistIds(`UUSH${diceSuffix}`, 60).catch(() => []),
    collectPlaylistIds(`UULV${diceSuffix}`, 30).catch(() => []),
    collectPlaylistIds(DICE_SONRAY_UPLOADS, 60).catch(() => []),
    collectPlaylistIds(`UULF${tadaSuffix}`, 30, isTadaDiceVideo).catch(() => []),
    collectPlaylistIds(`UUSH${tadaSuffix}`, 30, isTadaDiceVideo).catch(() => []),
    collectPlaylistIds(`UULV${tadaSuffix}`, 15, isTadaDiceVideo).catch(() => []),
    collectPlaylistIds(TADA_LABELS_UPLOADS, 30, isTadaDiceVideo).catch(() => []),
  ]);

  const authShortSet = new Set([...diceShortIds, ...tadaShortIds]);
  const authLiveSet = new Set([...diceLiveIds, ...tadaLiveIds]);
  const authVideoSet = new Set([...diceVideoIds, ...tadaVideoIds]);

  const uniqueIds = Array.from(
    new Set([
      ...diceShortIds,
      ...diceLiveIds,
      ...diceVideoIds,
      ...diceAllIds,
      ...tadaShortIds,
      ...tadaLiveIds,
      ...tadaVideoIds,
      ...tadaAllIds,
    ])
  );
  const videos: DiceTubeVideo[] = [];

  for (let i = 0; i < uniqueIds.length; i += 50) {
    const chunk = uniqueIds.slice(i, i + 50);
    const vUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    vUrl.searchParams.set('part', 'snippet,contentDetails,statistics,liveStreamingDetails');
    vUrl.searchParams.set('id', chunk.join(','));
    vUrl.searchParams.set('key', apiKey);
    const vData = await fetchJsonWithTimeout(vUrl.toString());
    const items = Array.isArray(vData?.items) ? vData.items : [];
    for (const item of items) {
      const id = String(item?.id || '');
      if (!id) continue;
      const snippet = item.snippet || {};
      const title = String(snippet.title || '').trim();
      const description = String(snippet.description || '').trim();
      const chId = String(snippet.channelId || DICE_SONRAY_CHANNEL_ID);
      if (chId === TADA_LABELS_CHANNEL_ID && !isTadaDiceVideo(title, description)) {
        continue;
      }
      const durationSec = parseIsoDurationToSec(item?.contentDetails?.duration);
      const isLiveNow = snippet.liveBroadcastContent === 'live';
      const hasLiveDetails = Boolean(item?.liveStreamingDetails?.actualStartTime);
      const forcedType: DiceTubeVideoType | undefined = isLiveNow
        ? 'live'
        : authShortSet.has(id)
          ? 'short'
          : authLiveSet.has(id)
            ? 'live'
            : authVideoSet.has(id)
              ? 'video'
              : undefined;
      const type = classifyVideoType({
        title,
        description,
        durationSec,
        hasLiveDetails,
        isLiveNow,
        forcedType,
      });
      const category = classifyVideoCategory({ title, description, type });
      const thumbs = snippet.thumbnails || {};
      const thumbnail =
        thumbs.medium?.url ||
        thumbs.high?.url ||
        `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
      const thumbnailHigh =
        thumbs.maxres?.url ||
        thumbs.standard?.url ||
        thumbs.high?.url ||
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

      videos.push({
        id,
        title,
        description,
        channelId: chId,
        channelTitle:
          String(snippet.channelTitle || '') ||
          (chId === TADA_LABELS_CHANNEL_ID ? 'TADA LABELS' : 'DICE'),
        channelHandle:
          chId === TADA_LABELS_CHANNEL_ID ? '@tadalabels' : '@dice.sonray',
        publishedAt: String(snippet.publishedAt || new Date(0).toISOString()),
        thumbnail,
        thumbnailHigh,
        durationSec,
        durationText: isLiveNow ? 'LIVE' : formatDurationSec(durationSec),
        viewCount: Number(item?.statistics?.viewCount || 0),
        likeCount: Number(item?.statistics?.likeCount || 0),
        commentCount: Number(item?.statistics?.commentCount || 0),
        type,
        category,
        url:
          type === 'short'
            ? `https://www.youtube.com/shorts/${id}`
            : `https://www.youtube.com/watch?v=${id}`,
        isLiveNow,
      });
    }
  }

  videos.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return { channel: channelInfo, videos };
}

/**
 * Full-archive public YouTube fetcher using InnerTube continuation pagination.
 * Supports modern `lockupViewModel`, `shortsLockupViewModel`, `videoRenderer`,
 * and `reelItemRenderer` across ALL pages from the very first upload to today.
 */
async function fetchFromPublicYouTube(): Promise<{
  channel: DiceTubeChannelInfo;
  videos: DiceTubeVideo[];
}> {
  const channelInfo = createDefaultChannelInfo();
  const shortsMap = new Map<string, DiceTubeVideo>();
  const livesMap = new Map<string, DiceTubeVideo>();
  const videosMap = new Map<string, DiceTubeVideo>();
  const extrasMap = new Map<string, DiceTubeVideo>();
  const rssMap = new Map<
    string,
    {
      id: string;
      title: string;
      description: string;
      channelId: string;
      channelTitle: string;
      channelHandle: string;
      publishedAt: string;
      viewCount: number;
    }
  >();

  const parseLockupItem = (
    target: Map<string, DiceTubeVideo>,
    lm: any,
    defaultChannelId: string,
    defaultChannelTitle: string,
    defaultHandle: string,
    forcedType: DiceTubeVideoType | undefined,
    orderIdx: number,
    filter?: (title: string, desc: string) => boolean
  ) => {
    const id = String(lm?.contentId || '');
    if (!id || target.has(id)) return;
    const meta = lm?.metadata?.lockupMetadataViewModel;
    const title = extractText(meta?.title).trim();
    if (!title) return;
    if (filter && !filter(title, '')) return;

    const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows || [];
    let viewCount = 0;
    let publishedText = '';
    for (const row of rows) {
      for (const part of row?.metadataParts || []) {
        const text = extractText(part?.text).trim();
        const a11y = String(part?.accessibilityLabel || '').trim();
        if (!text && !a11y) continue;
        if (/view/i.test(a11y) || part?.leadingIcon?.name === 'PLAY_ARROW_OUTLINED') {
          viewCount = Math.max(viewCount, parseApproxViews(a11y || text));
        } else if (/\bago\b|streamed|premiered/i.test(a11y || text)) {
          if (!publishedText) publishedText = a11y || text;
        }
      }
    }

    let durationText = '';
    let isLiveNow = false;
    const overlays = lm?.contentImage?.thumbnailViewModel?.overlays || [];
    for (const ov of overlays) {
      const badges = ov?.thumbnailBottomOverlayViewModel?.badges || [];
      for (const b of badges) {
        const bm = b?.thumbnailBadgeViewModel;
        const bt = String(bm?.text || '').trim();
        const style = String(bm?.badgeStyle || '');
        if (style.includes('LIVE') || bt.toUpperCase() === 'LIVE') {
          isLiveNow = true;
          durationText = 'LIVE';
        } else if (bt && !durationText) {
          durationText = bt;
        }
      }
    }

    const durationSec = durationText === 'LIVE' ? 0 : parseDurationTextToSec(durationText);
    const type = classifyVideoType({
      title,
      description: '',
      durationSec,
      isLiveNow,
      forcedType: isLiveNow ? 'live' : forcedType,
    });
    const category = classifyVideoCategory({ title, description: '', type });

    target.set(id, {
      id,
      title,
      description: '',
      channelId: defaultChannelId,
      channelTitle: defaultChannelTitle,
      channelHandle: defaultHandle,
      publishedAt: parseRelativeAgeToIso(publishedText, orderIdx * 1000),
      publishedTimeText: normalizePublishedText(publishedText),
      thumbnail: canonicalThumb(id, type === 'short' ? 'hqdefault' : 'mqdefault'),
      thumbnailHigh: canonicalThumb(id, 'hqdefault'),
      durationSec,
      durationText: isLiveNow ? 'LIVE' : durationText || formatDurationSec(durationSec),
      viewCount,
      likeCount: 0,
      commentCount: 0,
      type,
      category,
      url:
        type === 'short'
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`,
      isLiveNow,
      sortOrderIndex: orderIdx,
    });
  };

  const parseVideoRenderer = (
    target: Map<string, DiceTubeVideo>,
    vr: any,
    defaultChannelId: string,
    defaultChannelTitle: string,
    defaultHandle: string,
    forcedType: DiceTubeVideoType | undefined,
    orderIdx: number,
    filter?: (title: string, desc: string) => boolean
  ) => {
    const id = String(vr?.videoId || '');
    if (!id || target.has(id)) return;
    const title = extractText(vr.title).trim();
    if (!title) return;
    const desc = extractText(vr.descriptionSnippet).trim();
    if (filter && !filter(title, desc)) return;

    const durationText =
      extractText(vr.lengthText).trim() ||
      String(
        vr?.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text
          ?.simpleText || ''
      ).trim();
    const durationSec = parseDurationTextToSec(durationText);
    const publishedText = extractText(vr.publishedTimeText).trim();
    const viewText =
      extractText(vr.viewCountText) || extractText(vr.shortViewCountText);
    const isLiveNow =
      vr?.badges?.some(
        (b: any) =>
          b?.metadataBadgeRenderer?.style === 'BADGE_STYLE_TYPE_LIVE_NOW'
      ) || durationText.toUpperCase() === 'LIVE';
    const type = classifyVideoType({
      title,
      description: desc,
      durationSec,
      isLiveNow,
      forcedType: isLiveNow ? 'live' : forcedType,
    });
    const category = classifyVideoCategory({ title, description: desc, type });
    target.set(id, {
      id,
      title,
      description: desc,
      channelId: defaultChannelId,
      channelTitle: defaultChannelTitle,
      channelHandle: defaultHandle,
      publishedAt: parseRelativeAgeToIso(publishedText, orderIdx * 1000),
      publishedTimeText: normalizePublishedText(publishedText),
      thumbnail: canonicalThumb(id, type === 'short' ? 'hqdefault' : 'mqdefault'),
      thumbnailHigh: canonicalThumb(id, 'hqdefault'),
      durationSec,
      durationText: isLiveNow ? 'LIVE' : durationText || formatDurationSec(durationSec),
      viewCount: parseApproxViews(viewText),
      likeCount: 0,
      commentCount: 0,
      type,
      category,
      url:
        type === 'short'
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`,
      isLiveNow,
      sortOrderIndex: orderIdx,
    });
  };

  const parseReelItem = (
    target: Map<string, DiceTubeVideo>,
    rr: any,
    defaultChannelId: string,
    defaultChannelTitle: string,
    defaultHandle: string,
    orderIdx: number,
    filter?: (title: string, desc: string) => boolean
  ) => {
    const id = String(
      rr?.videoId ||
        rr?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
        ''
    );
    if (!id || target.has(id)) return;
    const title =
      extractText(rr.headline).trim() ||
      String(rr?.overlayMetadata?.primaryText?.content || '').trim() ||
      'DICE Short';
    if (filter && !filter(title, '#shorts')) return;
    const viewText =
      extractText(rr.viewCountText) ||
      String(rr?.overlayMetadata?.secondaryText?.content || '');

    target.set(id, {
      id,
      title,
      description: '#shorts',
      channelId: defaultChannelId,
      channelTitle: defaultChannelTitle,
      channelHandle: defaultHandle,
      // Keep shorts strictly ordered by their YouTube Shorts tab order (newest -> oldest)
      publishedAt: new Date(Math.max(0, Date.now() - (orderIdx + 1) * 3600_000)).toISOString(),
      thumbnail: canonicalThumb(id, 'hqdefault'),
      thumbnailHigh: canonicalThumb(id, 'hqdefault'),
      durationSec: 30,
      durationText: 'SHORTS',
      viewCount: parseApproxViews(viewText),
      likeCount: 0,
      commentCount: 0,
      type: 'short',
      category: 'shorts',
      url: `https://www.youtube.com/shorts/${id}`,
      sortOrderIndex: orderIdx,
    });
  };

  const scrapeChannelTabAllPages = async (
    target: Map<string, DiceTubeVideo>,
    url: string,
    defaultChannelId: string,
    defaultChannelTitle: string,
    defaultHandle: string,
    forcedType: DiceTubeVideoType | undefined,
    maxPages: number,
    filter?: (title: string, desc: string) => boolean
  ) => {
    try {
      const html = await fetchTextWithTimeout(url, 15000);
      const { apiKey, clientVersion } = extractInnertubeConfig(html);
      const data = extractYtInitialData(html);
      if (!data) return;

      if (defaultChannelId === DICE_SONRAY_CHANNEL_ID) {
        const avatarThumb =
          data?.metadata?.channelMetadataRenderer?.avatar?.thumbnails?.[0]?.url;
        if (avatarThumb) channelInfo.avatar = avatarThumb;
        const chDesc = data?.metadata?.channelMetadataRenderer?.description;
        if (chDesc) channelInfo.description = chDesc;
        const bannerSources =
          data?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel?.banner
            ?.imageBannerViewModel?.image?.sources || [];
        if (!channelInfo.banner && bannerSources.length > 0) {
          channelInfo.banner = bannerSources[bannerSources.length - 1]?.url || '';
        }
      }

      const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
      const activeTab = tabs.find((t: any) => t?.tabRenderer?.selected)?.tabRenderer;
      const rootNode = activeTab?.content?.richGridRenderer?.contents || data;
      const initialContents = Array.isArray(rootNode) ? rootNode : null;

      let orderIdx = target.size;
      const ingest = (node: any) => {
        const found = {
          video: [] as any[],
          lockup: [] as any[],
          reel: [] as any[],
          continuation: null as string | null,
        };
        collectRenderersFromNode(node, found);
        for (const lm of found.lockup) {
          parseLockupItem(
            target,
            lm,
            defaultChannelId,
            defaultChannelTitle,
            defaultHandle,
            forcedType,
            orderIdx++,
            filter
          );
        }
        for (const vr of found.video) {
          parseVideoRenderer(
            target,
            vr,
            defaultChannelId,
            defaultChannelTitle,
            defaultHandle,
            forcedType,
            orderIdx++,
            filter
          );
        }
        for (const rr of found.reel) {
          parseReelItem(
            target,
            rr,
            defaultChannelId,
            defaultChannelTitle,
            defaultHandle,
            orderIdx++,
            filter
          );
        }
        return found.continuation;
      };

      let continuation =
        (initialContents ? findContinuationToken(initialContents) : null) ||
        ingest(rootNode);
      if (initialContents) {
        ingest(initialContents);
      }

      // Paginate through EVERY continuation page up to maxPages so we collect Day-1 to present
      if (apiKey && continuation) {
        const seenTokens = new Set<string>();
        const endpoint = url.includes('/search')
          ? `https://www.youtube.com/youtubei/v1/search?key=${encodeURIComponent(apiKey)}`
          : `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(apiKey)}`;

        for (let page = 1; page < maxPages; page += 1) {
          if (!continuation || seenTokens.has(continuation)) break;
          seenTokens.add(continuation);

          try {
            const payload = await postJsonWithTimeout(
              endpoint,
              {
                context: {
                  client: {
                    clientName: 'WEB',
                    clientVersion,
                    hl: 'en',
                    gl: 'TH',
                  },
                },
                continuation,
              },
              14000
            );
            const actions = [
              ...(payload?.onResponseReceivedActions || []),
              ...(payload?.onResponseReceivedCommands || []),
            ];
            let pageItems: any[] = [];
            for (const act of actions) {
              const items = act?.appendContinuationItemsAction?.continuationItems;
              if (Array.isArray(items)) pageItems = pageItems.concat(items);
            }
            if (pageItems.length === 0) break;

            const nextTok = findContinuationToken(pageItems);
            ingest(pageItems);
            continuation = nextTok;
          } catch {
            break;
          }
        }
      }
    } catch {
      // Ignore individual tab failure
    }
  };

  const scrapeRss = async (
    channelId: string,
    defaultChannelTitle: string,
    defaultHandle: string,
    filter?: (title: string, desc: string) => boolean
  ) => {
    try {
      const xml = await fetchTextWithTimeout(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
        10000
      );
      const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
      for (const entry of entries) {
        const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
        const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
        const pubMatch = entry.match(/<published>([^<]+)<\/published>/);
        const descMatch = entry.match(
          /<media:description>([\s\S]*?)<\/media:description>/
        );
        const viewsMatch = entry.match(/<media:statistics views="(\d+)"/);
        const id = idMatch?.[1]?.trim();
        const title = titleMatch ? decodeXmlEntities(titleMatch[1]).trim() : '';
        if (!id || !title) continue;
        const desc = descMatch ? decodeXmlEntities(descMatch[1]).trim() : '';
        if (filter && !filter(title, desc)) continue;
        const publishedAt = pubMatch?.[1]?.trim() || new Date(0).toISOString();
        const viewCount = Number(viewsMatch?.[1] || 0);
        if (!rssMap.has(id)) {
          rssMap.set(id, {
            id,
            title,
            description: desc,
            channelId,
            channelTitle: defaultChannelTitle,
            channelHandle: defaultHandle,
            publishedAt,
            viewCount,
          });
        }
      }
    } catch {
      // Ignore RSS failure
    }
  };

  await Promise.all([
    // ALL @dice.sonray authoritative tabs (isolated into separate maps so race order never affects type)
    scrapeChannelTabAllPages(
      shortsMap,
      'https://www.youtube.com/@dice.sonray/shorts',
      DICE_SONRAY_CHANNEL_ID,
      'DICE',
      '@dice.sonray',
      'short',
      60
    ),
    scrapeChannelTabAllPages(
      livesMap,
      'https://www.youtube.com/@dice.sonray/streams',
      DICE_SONRAY_CHANNEL_ID,
      'DICE',
      '@dice.sonray',
      'live',
      30
    ),
    scrapeChannelTabAllPages(
      videosMap,
      'https://www.youtube.com/@dice.sonray/videos',
      DICE_SONRAY_CHANNEL_ID,
      'DICE',
      '@dice.sonray',
      'video',
      60
    ),
    // @TADALABELS authoritative tabs filtered to DICE content
    scrapeChannelTabAllPages(
      shortsMap,
      'https://www.youtube.com/@TADALABELS/shorts',
      TADA_LABELS_CHANNEL_ID,
      'TADA LABELS',
      '@tadalabels',
      'short',
      25,
      isTadaDiceVideo
    ),
    scrapeChannelTabAllPages(
      livesMap,
      'https://www.youtube.com/@TADALABELS/streams',
      TADA_LABELS_CHANNEL_ID,
      'TADA LABELS',
      '@tadalabels',
      'live',
      15,
      isTadaDiceVideo
    ),
    scrapeChannelTabAllPages(
      videosMap,
      'https://www.youtube.com/@TADALABELS/videos',
      TADA_LABELS_CHANNEL_ID,
      'TADA LABELS',
      '@tadalabels',
      'video',
      25,
      isTadaDiceVideo
    ),
    // Search fallback for older @TADALABELS videos mentioning DICE
    scrapeChannelTabAllPages(
      extrasMap,
      'https://www.youtube.com/@TADALABELS/search?query=DICE',
      TADA_LABELS_CHANNEL_ID,
      'TADA LABELS',
      '@tadalabels',
      undefined,
      15,
      isTadaDiceVideo
    ),
    // RSS collected separately purely for exact ISO published dates, descriptions, & latest views
    scrapeRss(DICE_SONRAY_CHANNEL_ID, 'DICE', '@dice.sonray'),
    scrapeRss(TADA_LABELS_CHANNEL_ID, 'TADA LABELS', '@tadalabels', isTadaDiceVideo),
  ]);

  // Merge strictly by authoritative source priority:
  // 1) /shorts tab  2) /streams tab  3) /videos tab  4) search extras  5) RSS-only unknowns
  const merged = new Map<string, DiceTubeVideo>();

  for (const [id, item] of shortsMap) {
    merged.set(id, {
      ...item,
      type: 'short',
      category: 'shorts',
      thumbnail: canonicalThumb(id, 'hqdefault'),
      thumbnailHigh: canonicalThumb(id, 'hqdefault'),
      url: `https://www.youtube.com/shorts/${id}`,
    });
  }
  for (const [id, item] of livesMap) {
    if (merged.has(id)) continue;
    merged.set(id, {
      ...item,
      type: 'live',
      category: 'live',
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  }
  for (const [id, item] of videosMap) {
    if (merged.has(id)) continue;
    const type: DiceTubeVideoType = item.isLiveNow ? 'live' : 'video';
    merged.set(id, {
      ...item,
      type,
      category: classifyVideoCategory({ title: item.title, description: item.description, type }),
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  }

  // Track items whose type came only from non-authoritative sources (search or RSS)
  const uncertainIds: string[] = [];
  for (const [id, item] of extrasMap) {
    if (merged.has(id)) continue;
    merged.set(id, item);
    if (item.type !== 'live' && (item.durationSec === 0 || item.durationSec <= 185)) {
      uncertainIds.push(id);
    }
  }
  for (const [id, rss] of rssMap) {
    const existing = merged.get(id);
    if (existing) {
      // Enrich metadata ONLY — NEVER overwrite authoritative type!
      if (rss.publishedAt && rss.publishedAt !== new Date(0).toISOString()) {
        existing.publishedAt = rss.publishedAt;
      }
      if (!existing.description && rss.description) {
        existing.description = rss.description;
      }
      if (rss.viewCount > existing.viewCount) {
        existing.viewCount = rss.viewCount;
      }
      if (existing.type === 'video') {
        existing.category = classifyVideoCategory({
          title: existing.title,
          description: existing.description,
          type: 'video',
        });
      }
      continue;
    }
    const type = classifyVideoType({
      title: rss.title,
      description: rss.description,
      durationSec: 0,
    });
    merged.set(id, {
      id,
      title: rss.title,
      description: rss.description,
      channelId: rss.channelId,
      channelTitle: rss.channelTitle,
      channelHandle: rss.channelHandle,
      publishedAt: rss.publishedAt,
      thumbnail: canonicalThumb(id, type === 'short' ? 'hqdefault' : 'mqdefault'),
      thumbnailHigh: canonicalThumb(id, 'hqdefault'),
      durationSec: 0,
      durationText: type === 'short' ? 'SHORTS' : '',
      viewCount: rss.viewCount,
      likeCount: 0,
      commentCount: 0,
      type,
      category: classifyVideoCategory({ title: rss.title, description: rss.description, type }),
      url:
        type === 'short'
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`,
    });
    if (type !== 'live') {
      uncertainIds.push(id);
    }
  }

  // Deterministically verify uncertain items (e.g. RSS-only @tadalabels uploads) via /shorts HEAD redirect
  if (uncertainIds.length > 0) {
    const uniqueUncertain = Array.from(new Set(uncertainIds)).slice(0, 60);
    const checks = await resolveShortChecksBounded(uniqueUncertain, 6);
    for (const [id, isShort] of checks) {
      const item = merged.get(id);
      if (!item || item.type === 'live') continue;
      if (isShort) {
        item.type = 'short';
        item.category = 'shorts';
        item.durationText = item.durationText || 'SHORTS';
        item.thumbnail = canonicalThumb(id, 'hqdefault');
        item.thumbnailHigh = canonicalThumb(id, 'hqdefault');
        item.url = `https://www.youtube.com/shorts/${id}`;
      } else if (item.type === 'short') {
        item.type = 'video';
        item.category = classifyVideoCategory({
          title: item.title,
          description: item.description,
          type: 'video',
        });
        item.thumbnail = canonicalThumb(id, 'mqdefault');
        item.url = `https://www.youtube.com/watch?v=${id}`;
      }
    }
  }

  const videos = Array.from(merged.values()).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return { channel: channelInfo, videos };
}

export function registerDicetubeRoutes(opts: {
  app: Express;
  dataDir: string;
}): void {
  const { app, dataDir } = opts;
  const cacheFile = path.resolve(dataDir, 'dicetube-cache.json');

  let memCache: StoredCache | null = null;
  let serializedCache: {
    etag: string;
    raw: Buffer;
    gzip: Buffer | null;
    br: Buffer | null;
    fetchedAtMs: number;
  } | null = null;
  let inFlight: Promise<StoredCache> | null = null;
  let lastRefreshAttemptMs = 0;
  let lastError: string | null = null;
  const sseClients = new Set<Response>();

  const sanitizeVideos = (videos: DiceTubeVideo[]): DiceTubeVideo[] =>
    videos.map((v) => {
      const normalizedType: DiceTubeVideoType =
        v.type === 'short' || v.url?.includes('/shorts/') || v.category === 'shorts'
          ? 'short'
          : v.type === 'live' || v.isLiveNow || v.category === 'live'
            ? 'live'
            : 'video';
      const normalizedCategory: DiceTubeCategoryKey =
        normalizedType === 'short'
          ? 'shorts'
          : normalizedType === 'live'
            ? 'live'
            : v.category && v.category !== 'shorts' && v.category !== 'live'
              ? v.category
              : classifyVideoCategory({
                  title: v.title,
                  description: v.description || '',
                  type: 'video',
                });
      const normalizedUrl =
        normalizedType === 'short'
          ? `https://www.youtube.com/shorts/${v.id}`
          : `https://www.youtube.com/watch?v=${v.id}`;
      const hasSignedLow = v.thumbnail?.includes('sqp=') || v.thumbnail?.includes('?rs=');
      const hasSignedHigh =
        v.thumbnailHigh?.includes('sqp=') || v.thumbnailHigh?.includes('?rs=');
      const nextThumb = hasSignedLow
        ? canonicalThumb(v.id, normalizedType === 'short' ? 'hqdefault' : 'mqdefault')
        : v.thumbnail;
      const nextThumbHigh = hasSignedHigh ? canonicalThumb(v.id, 'hqdefault') : v.thumbnailHigh;

      if (
        normalizedType === v.type &&
        normalizedCategory === v.category &&
        normalizedUrl === v.url &&
        nextThumb === v.thumbnail &&
        nextThumbHigh === v.thumbnailHigh
      ) {
        return v;
      }
      return {
        ...v,
        type: normalizedType,
        category: normalizedCategory,
        url: normalizedUrl,
        thumbnail: nextThumb,
        thumbnailHigh: nextThumbHigh,
      };
    });

  const buildSerializedPayload = async (data: StoredCache) => {
    const payload: DiceTubeChannelPayload = {
      ok: true,
      source: data.source,
      fetchedAt: new Date(data.fetchedAtMs).toISOString(),
      channel: data.channel,
      stats: buildStats(data.videos),
      videos: data.videos,
      warning: lastError && data.videos.length === 0 ? lastError : null,
    };
    const raw = Buffer.from(JSON.stringify(payload), 'utf8');
    const hash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16);
    const etag = `"dt-${data.videos.length}-${hash}"`;
    const [gzip, br] = await Promise.all([
      gzipAsync(raw, { level: 5 }).catch(() => null),
      brotliAsync(raw, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      }).catch(() => null),
    ]);
    serializedCache = {
      etag,
      raw,
      gzip: gzip && gzip.length < raw.length ? gzip : null,
      br: br && br.length < raw.length ? br : null,
      fetchedAtMs: data.fetchedAtMs,
    };
    return serializedCache;
  };

  const readCache = async (): Promise<StoredCache | null> => {
    if (memCache) return memCache;
    try {
      const raw = await fs.readFile(cacheFile, 'utf8');
      const parsed = JSON.parse(raw) as StoredCache;
      if (
        parsed &&
        parsed.version === CACHE_VERSION &&
        Array.isArray(parsed.videos) &&
        parsed.channel
      ) {
        parsed.videos = sanitizeVideos(parsed.videos);
        memCache = parsed;
        return parsed;
      }
    } catch {
      // No cache yet or outdated version
    }
    return null;
  };

  const writeCache = async (next: StoredCache): Promise<void> => {
    next.videos = sanitizeVideos(next.videos);
    memCache = next;
    serializedCache = null;
    try {
      await fs.mkdir(path.dirname(cacheFile), { recursive: true });
      const tmp = `${cacheFile}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(next), 'utf8');
      await fs.rename(tmp, cacheFile);
    } catch {
      // Non-fatal cache write error
    }
  };

  const broadcastSse = (event: string, data: Record<string, unknown>): void => {
    const chunk = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(chunk);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const syncNow = async (opts?: { force?: boolean }): Promise<StoredCache> => {
    const existing = await readCache();
    const now = Date.now();
    const isFresh =
      existing &&
      existing.version === CACHE_VERSION &&
      existing.videos.length > 0 &&
      now - existing.fetchedAtMs < CACHE_TTL_MS;

    if (!opts?.force && isFresh) return existing;
    if (opts?.force && existing && now - lastRefreshAttemptMs < REFRESH_COOLDOWN_MS) {
      return existing;
    }
    if (inFlight) return inFlight;

    lastRefreshAttemptMs = now;
    const task: Promise<StoredCache> = (async (): Promise<StoredCache> => {
      const prevIds = new Set((existing?.videos || []).map((v) => v.id));
      let result: { channel: DiceTubeChannelInfo; videos: DiceTubeVideo[] } | null = null;
      let source: 'youtube-api' | 'public-fallback' = 'public-fallback';
      const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();

      if (apiKey) {
        try {
          const apiRes = await fetchFromYouTubeApi(apiKey);
          if (apiRes.videos.length > 0) {
            result = apiRes;
            source = 'youtube-api';
            lastError = null;
          }
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'YouTube API error';
        }
      }

      if (!result) {
        try {
          const pubRes = await fetchFromPublicYouTube();
          if (pubRes.videos.length > 0) {
            result = pubRes;
            source = 'public-fallback';
          }
        } catch (err) {
          if (!lastError) {
            lastError = err instanceof Error ? err.message : 'YouTube fetch error';
          }
        }
      }

      if (result && result.videos.length > 0) {
        // Guard: never replace a full archive cache with a tiny partial scrape during transient failures
        if (
          existing &&
          existing.videos.length >= 100 &&
          result.videos.length < existing.videos.length * 0.5
        ) {
          return existing;
        }
        const next: StoredCache = {
          version: CACHE_VERSION,
          fetchedAtMs: Date.now(),
          source,
          channel: result.channel,
          videos: result.videos,
        };
        await writeCache(next);
        void buildSerializedPayload(next).catch(() => {});

        if (prevIds.size > 0) {
          const added = result.videos.filter((v) => !prevIds.has(v.id));
          if (added.length > 0) {
            broadcastSse('new_videos', {
              count: added.length,
              videos: added.slice(0, 8),
              fetchedAt: new Date(next.fetchedAtMs).toISOString(),
              stats: buildStats(next.videos),
            });
          }
        }
        return next;
      }

      if (existing) return existing;
      return {
        version: CACHE_VERSION,
        fetchedAtMs: Date.now(),
        source: 'public-fallback',
        channel: createDefaultChannelInfo(),
        videos: [],
      };
    })();

    inFlight = task.finally(() => {
      inFlight = null;
    });

    return inFlight;
  };

  // Warm cache shortly after boot and poll periodically for SSE new_videos alerts
  setTimeout(() => {
    void syncNow().catch(() => {});
  }, 1500).unref();

  setInterval(() => {
    void syncNow({ force: true }).catch(() => {});
  }, AUTO_POLL_INTERVAL_MS).unref();

  setInterval(() => {
    for (const client of sseClients) {
      try {
        client.write(': ping\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  }, SSE_PING_INTERVAL_MS).unref();

  const handleHealth = (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'dicetube',
      cacheVersion: CACHE_VERSION,
      channelId: DICE_SONRAY_CHANNEL_ID,
      secondaryChannelId: TADA_LABELS_CHANNEL_ID,
      cachedVideos: memCache?.videos.length ?? 0,
      stats: memCache ? buildStats(memCache.videos) : null,
      sseClients: sseClients.size,
      timestamp: Date.now(),
    });
  };

  const handleChannel = async (req: Request, res: Response) => {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    try {
      const data = await syncNow({ force: refresh });
      const ser =
        serializedCache && serializedCache.fetchedAtMs === data.fetchedAtMs
          ? serializedCache
          : await buildSerializedPayload(data);

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('ETag', ser.etag);
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');

      if (req.headers['if-none-match'] === ser.etag) {
        res.status(304).end();
        return;
      }

      const acceptEnc = String(req.headers['accept-encoding'] || '');
      if (ser.br && /\bbr\b/i.test(acceptEnc)) {
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Content-Length', String(ser.br.length));
        res.end(ser.br);
        return;
      }
      if (ser.gzip && /\bgzip\b/i.test(acceptEnc)) {
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Length', String(ser.gzip.length));
        res.end(ser.gzip);
        return;
      }
      res.setHeader('Content-Length', String(ser.raw.length));
      res.end(ser.raw);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch channel data';
      res.status(502).json({
        ok: false,
        error: message,
        channel: createDefaultChannelInfo(),
        stats: { total: 0, videos: 0, shorts: 0, lives: 0, oldestYear: null },
        videos: [],
      });
    }
  };

  const handleStream = async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseClients.add(res);
    const cached = await readCache();
    res.write(
      `event: ready\ndata: ${JSON.stringify({
        channelId: String(req.query.channelId || DICE_SONRAY_CHANNEL_ID),
        totalCount: cached?.videos.length ?? 0,
        fetchedAt: cached ? new Date(cached.fetchedAtMs).toISOString() : null,
      })}\n\n`
    );

    req.on('close', () => {
      sseClients.delete(res);
    });
  };

  // Mount under both /dicetube/api/* (subpath-safe behind PocketBase proxy) and /api/*
  app.get(['/dicetube/api/health', '/api/health'], handleHealth);
  app.get(['/dicetube/api/youtube/channel', '/api/youtube/channel'], handleChannel);
  app.get(['/dicetube/api/youtube/stream', '/api/youtube/stream'], handleStream);
}
