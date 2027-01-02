import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { execFile, spawn } from 'child_process';
import crypto from 'crypto';
import { accessSync, constants as fsConstants, createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import fs from 'fs/promises';
import http from 'http';
import https from 'https';
import path from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import zlib from 'zlib';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { lookupUiTranslation } from './src/data/uiTranslations.ts';
import {
  maskBrandTermsForTranslation,
  sanitizeTranslatedBrandTerms,
} from './src/utils/translationGlossary.ts';
import {
  clearGiveawayFileDeleted,
  createEmptyGiveawayCatalogState,
  makeGiveawayFileTombstoneKey,
  markGiveawayFileDeleted,
  markGiveawayFolderDeleted,
  mergeGiveawayCatalogStates,
  normalizeGiveawaySlugKey,
  parseGiveawayCatalogState,
  SAFE_GIVEAWAY_SLUG_RE,
  upsertGiveawayFolder,
  type GiveawayAccent,
  type GiveawayCatalogState,
  type GiveawayFolderRecord,
} from './src/utils/giveawayCatalogSync.ts';
import {
  acceptsMarkdown,
  buildLinkHeader,
  buildLlmsTxt,
  buildMcpServerCard,
  buildRobotsTxt,
  buildSitemapXml,
  escapeHtml,
  handleMcpJsonRpc,
  injectSeoAndSsrIntoHtml,
  isCrawlerOrBotUserAgent,
  isKnownSpaRoute,
  isStaticFileLikePath,
  normalizeRoutePath,
  renderMarkdownForRoute,
  resolveSiteOrigin,
} from './serverAgentSeo.ts';
import { artistMembers as defaultArtistMembers } from './src/data/artists.ts';
import { defaultFaqs } from './src/data/faqs.ts';
import { galleryItems as defaultGalleryItems } from './src/data/gallery.ts';
import { newsItems as defaultNewsItems } from './src/data/news.ts';
import { scheduleEvents as defaultSchedules } from './src/data/schedules.ts';
import { defaultChangelogEntries, defaultSystemNotices } from './src/data/siteSettings.ts';
import { workItems as defaultWorkItems } from './src/data/works.ts';
import { registerGalaxyRoutes } from './serverGalaxy.ts';
import { registerContactRoutes } from './serverContact.ts';
import { registerDiceChartRoutes } from './serverDiceChart.ts';
import { registerDicetubeRoutes } from './serverDicetube.ts';
import { registerMvCounterRoutes } from './serverMvCounter.ts';
import { registerFansubRoutes } from './serverFansub.ts';
import { registerKetchupShopRoutes } from './serverKetchupShop.ts';
import { FEATURE_FLAGS } from './src/config/features.ts';
import {
  closeMysqlPool,
  enqueueMysqlAnalyticsPageview,
  getMysqlConfig,
  probeMysqlHealth,
} from './serverMysql.ts';
import { serverMetrics } from './serverMetrics.ts';
import { ConcurrencyGate, SingleFlightGroup } from './serverTrafficGuard.ts';
const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_MEDIA_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'avif',
  'gif',
  'mp4',
  'webm',
  'mov',
  'm4v',
  'ogv',
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'aac',
]);
const FORBIDDEN_MEDIA_PATH_PATTERNS =
  /(^|\/)(\.env|pfd-system|fan-members|contact-messages|admin-audit-log|client-errors|cms-state|fan-moderation|gallery-comments|translation-cache|site-analytics|mv-view-counter|dice-chart|little-galaxy|fansub-videos|media-registry)(\.|\/|$)|\.(json|sql|env|pem|key|crt|ts|tsx|js|mjs|html|htm|svg|php|sh)$/i;

interface RepoMediaAssetRecord {
  id: string;
  objectKey: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: 'image' | 'video' | 'audio';
  category: 'admin' | 'fan-gallery' | 'fan-avatar' | 'fansub' | 'migrated';
  uploadedBy?: string | null;
  source: 'repo' | 'local';
  createdAt: string;
  updatedAt: string;
}

function normalizeSafeMediaObjectKey(rawKey: string): string | null {
  const normalized = String(rawKey || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  if (!normalized || normalized.length > 320) return null;
  if (normalized.includes('..') || normalized.includes('\0') || normalized.includes('//')) {
    return null;
  }
  if (FORBIDDEN_MEDIA_PATH_PATTERNS.test(normalized)) {
    return null;
  }
  const parts = normalized.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return null;
  const lastSeg = parts[parts.length - 1];
  const extMatch = lastSeg.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch?.[1] || '';
  if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
    return null;
  }
  return normalized;
}

function extractLocalUploadKeyFromUrl(rawUrl: string): string | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/')) {
    return normalizeSafeMediaObjectKey(trimmed.slice('/uploads/'.length));
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname.startsWith('/uploads/')) {
      return normalizeSafeMediaObjectKey(decodeURIComponent(parsed.pathname.slice('/uploads/'.length)));
    }
  } catch {
    return null;
  }
  return null;
}

function detectMediaTypeFromKeyOrMime(
  keyOrName: string,
  mimeType?: string
): 'image' | 'video' | 'audio' {
  const lowerMime = String(mimeType || '').toLowerCase();
  if (lowerMime.startsWith('video/')) return 'video';
  if (lowerMime.startsWith('audio/')) return 'audio';
  const lower = String(keyOrName || '').toLowerCase();
  if (/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(lower)) return 'video';
  if (/\.(mp3|wav|m4a|ogg|aac)(\?|#|$)/i.test(lower)) return 'audio';
  return 'image';
}

async function readLocalMediaRegistry(registryFile: string): Promise<RepoMediaAssetRecord[]> {
  try {
    const raw = await fs.readFile(registryFile, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RepoMediaAssetRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalMediaRegistry(registryFile: string, records: RepoMediaAssetRecord[]): Promise<void> {
  await fs.mkdir(path.dirname(registryFile), { recursive: true });
  const tmp = `${registryFile}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(records, null, 2), 'utf8');
  await fs.rename(tmp, registryFile);
}

async function recordMediaAssetMetadata(params: {
  registryFile: string;
  objectKey: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  category: RepoMediaAssetRecord['category'];
  uploadedBy?: string | null;
  source?: RepoMediaAssetRecord['source'];
}): Promise<RepoMediaAssetRecord | null> {
  const safeKey = normalizeSafeMediaObjectKey(params.objectKey);
  if (!safeKey) return null;
  const nowIso = new Date().toISOString();
  const record: RepoMediaAssetRecord = {
    id: `media-${crypto.createHash('sha1').update(safeKey).digest('hex').slice(0, 16)}`,
    objectKey: safeKey,
    publicUrl: params.publicUrl,
    mimeType: params.mimeType || 'application/octet-stream',
    sizeBytes: Math.max(0, Math.floor(params.sizeBytes || 0)),
    mediaType: detectMediaTypeFromKeyOrMime(safeKey, params.mimeType),
    category: params.category,
    uploadedBy: params.uploadedBy || null,
    source: params.source || 'repo',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  try {
    const existing = await readLocalMediaRegistry(params.registryFile);
    const filtered = existing.filter((item) => item && item.objectKey !== safeKey);
    const prev = existing.find((item) => item && item.objectKey === safeKey);
    if (prev?.createdAt) record.createdAt = prev.createdAt;
    await writeLocalMediaRegistry(params.registryFile, [record, ...filtered].slice(0, 5000));
  } catch {
    // Non-blocking local registry update
  }
  return record;
}

async function removeMediaAssetMetadata(params: {
  registryFile: string;
  objectKey: string;
}): Promise<void> {
  const safeKey = normalizeSafeMediaObjectKey(params.objectKey);
  if (!safeKey) return;
  try {
    const existing = await readLocalMediaRegistry(params.registryFile);
    const next = existing.filter((item) => item && item.objectKey !== safeKey);
    if (next.length !== existing.length) {
      await writeLocalMediaRegistry(params.registryFile, next);
    }
  } catch {
    // Ignore local registry delete error
  }
}

const gzipAsync = promisify(zlib.gzip);
const brotliAsync = promisify(zlib.brotliCompress);
const execFileAsync = promisify(execFile);
const scryptAsync = promisify(crypto.scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number
) => Promise<Buffer>;
const GEMINI_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
const geminiModelCooldownMap = new Map<string, number>();
const geminiClientPool = new Map<string, GoogleGenAI>();
function getGeminiClient(apiKey: string): GoogleGenAI {
  let client = geminiClientPool.get(apiKey);
  if (!client) {
    if (geminiClientPool.size >= 4) {
      geminiClientPool.clear();
    }
    client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    geminiClientPool.set(apiKey, client);
  }
  return client;
}
let serverGtxCooldownUntilMs = 0;
let serverMyMemoryCooldownUntilMs = 0;

type SharpFactory = (input: string | Buffer) => {
  rotate: () => any;
  resize: (opts: { width: number; withoutEnlargement?: boolean }) => any;
  webp: (opts: { quality?: number; effort?: number }) => any;
  avif: (opts: { quality?: number; effort?: number }) => any;
  toFile: (file: string) => Promise<unknown>;
};

let sharpFactoryPromise: Promise<SharpFactory | null> | null = null;
async function getSharpFactory(): Promise<SharpFactory | null> {
  if (!sharpFactoryPromise) {
    sharpFactoryPromise = import('sharp')
      .then((mod) => {
        const fn = (mod && 'default' in mod ? (mod as { default: unknown }).default : mod) as unknown;
        if (typeof fn === 'function') {
          try {
            const sharpMod = fn as unknown as {
              concurrency?: (n?: number) => number;
              cache?: (opts?: { memory?: number; files?: number; items?: number } | boolean) => unknown;
            };
            sharpMod.concurrency?.(1);
            sharpMod.cache?.({ memory: 24, files: 10, items: 40 });
          } catch {
            // Ignore sharp tuning errors
          }
          return fn as SharpFactory;
        }
        return null;
      })
      .catch(() => null);
  }
  return sharpFactoryPromise;
}

async function remuxMp4FastStart(buffer: Buffer, ext: string): Promise<Buffer> {
  if (!['mp4', 'm4v', 'mov'].includes(ext.toLowerCase())) {
    return buffer;
  }
  // Quick check: if moov atom is already in the first 64KB, skip spawning ffmpeg
  if (buffer.subarray(0, Math.min(buffer.length, 65536)).includes(Buffer.from('moov'))) {
    return buffer;
  }
  const tmpId = `${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const tmpIn = path.join('/tmp', `pfd-in-${tmpId}.${ext}`);
  const tmpOut = path.join('/tmp', `pfd-out-${tmpId}.mp4`);
  try {
    await fs.writeFile(tmpIn, buffer);
    await execFileAsync(
      'ffmpeg',
      ['-y', '-i', tmpIn, '-c', 'copy', '-movflags', '+faststart', tmpOut],
      { timeout: 15000 }
    );
    const remuxed = await fs.readFile(tmpOut);
    return remuxed.length > 0 ? remuxed : buffer;
  } catch {
    return buffer;
  } finally {
    await fs.unlink(tmpIn).catch(() => {});
    await fs.unlink(tmpOut).catch(() => {});
  }
}

function safeSetHeader(res: Response, name: string, value: string): void {
  if (!res.headersSent && !res.writableEnded) {
    res.setHeader(name, value);
  }
}

async function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number, fallbackMessage = 'Timeout'): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(fallbackMessage)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isGeminiQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /429|RESOURCE_EXHAUSTED|quota|rate[- ]?limit/i.test(msg);
}

function getAvailableGeminiModels(): string[] {
  const now = Date.now();
  return GEMINI_TEXT_MODELS.filter((m) => now >= (geminiModelCooldownMap.get(m) ?? 0));
}

function noteGeminiModelCooldown(model: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (isGeminiQuotaError(err)) {
    const delayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    const delaySec = delayMatch ? Math.min(Math.max(Number(delayMatch[1]) || 1800, 60), 3600) : 1800;
    const until = Date.now() + delaySec * 1000;
    geminiModelCooldownMap.set(model, Math.max(geminiModelCooldownMap.get(model) ?? 0, until));
  }
}

function hasThaiScriptServer(text: string): boolean {
  return /[\u0E00-\u0E7F]/.test(text);
}

function detectTextSourceLangServer(text: string): string {
  if (hasThaiScriptServer(text)) return 'th';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(text)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  return 'en';
}

function decodeBasicHtmlEntitiesServer(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function isUntranslatedIdentity(orig: string, translated: string, targetLang: string): boolean {
  const a = orig.trim();
  const b = translated.trim();
  if (!b) return true;
  if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|PLEASE SELECT TWO DISTINCT|NO QUERY SPECIFIED/i.test(b)) {
    return true;
  }
  if (a === b && targetLang !== 'th') {
    if (hasThaiScriptServer(a)) return true;
  }
  return false;
}

interface SerializedPayloadCache {
  raw: Buffer;
  brotli: Buffer | null;
  gzip: Buffer | null;
  etag: string;
  builtAt: number;
}

function matchesIfNoneMatch(headerVal: string | undefined, etag: string): boolean {
  if (!headerVal) return false;
  if (headerVal.trim() === '*') return true;
  const normalizedTarget = etag.replace(/^W\//, '');
  return headerVal
    .split(',')
    .some((token) => token.trim().replace(/^W\//, '') === normalizedTarget);
}

async function compressBufferBoth(
  raw: Buffer,
  brotliQuality = 4
): Promise<{ brotli: Buffer | null; gzip: Buffer | null }> {
  if (raw.length <= 512) {
    return { brotli: null, gzip: null };
  }
  const [brotli, gzip] = await Promise.all([
    brotliAsync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: brotliQuality },
    }).catch(() => null),
    gzipAsync(raw, { level: 5 }).catch(() => null),
  ]);
  return {
    brotli: brotli && brotli.length < raw.length ? brotli : null,
    gzip: gzip && gzip.length < raw.length ? gzip : null,
  };
}

async function buildSerializedPayload(data: unknown): Promise<SerializedPayloadCache> {
  const json = JSON.stringify(data);
  const raw = Buffer.from(json, 'utf8');
  const etag = `"${crypto.createHash('sha1').update(raw).digest('hex')}"`;
  const { brotli, gzip } = await compressBufferBoth(raw, 4);
  return { raw, brotli, gzip, etag, builtAt: Date.now() };
}

function sendCachedBufferResponse(
  req: Request,
  res: Response,
  cached: SerializedPayloadCache,
  contentType = 'application/json; charset=utf-8',
  statusCode = 200
): void {
  if (res.headersSent || res.writableEnded) return;
  if (!res.getHeader('Vary')) {
    safeSetHeader(res, 'Vary', 'Accept-Encoding');
  }
  safeSetHeader(res, 'ETag', cached.etag);
  if (matchesIfNoneMatch(typeof req.headers['if-none-match'] === 'string' ? req.headers['if-none-match'] : undefined, cached.etag)) {
    res.status(304).end();
    return;
  }
  safeSetHeader(res, 'Content-Type', contentType);
  if (req.method === 'HEAD') {
    res.status(statusCode).end();
    return;
  }
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (cached.brotli && /\bbr\b/i.test(acceptEncoding)) {
    safeSetHeader(res, 'Content-Encoding', 'br');
    res.status(statusCode).send(cached.brotli);
    return;
  }
  if (cached.gzip && /\bgzip\b/i.test(acceptEncoding)) {
    safeSetHeader(res, 'Content-Encoding', 'gzip');
    res.status(statusCode).send(cached.gzip);
    return;
  }
  res.status(statusCode).send(cached.raw);
}

async function sendCompressedJson(req: Request, res: Response, payload: unknown): Promise<void> {
  if (res.headersSent || res.writableEnded) return;
  const json = JSON.stringify(payload);
  const raw = Buffer.from(json, 'utf8');
  safeSetHeader(res, 'Vary', 'Accept-Encoding');
  safeSetHeader(res, 'Content-Type', 'application/json; charset=utf-8');
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (raw.length > 512) {
    if (/\bbr\b/i.test(acceptEncoding)) {
      try {
        const br = await brotliAsync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
        });
        if (res.headersSent || res.writableEnded) return;
        safeSetHeader(res, 'Content-Encoding', 'br');
        res.send(br);
        return;
      } catch {
        // Fallback below
      }
    }
    if (/\bgzip\b/i.test(acceptEncoding)) {
      try {
        const gz = await gzipAsync(raw, { level: 6 });
        if (res.headersSent || res.writableEnded) return;
        safeSetHeader(res, 'Content-Encoding', 'gzip');
        res.send(gz);
        return;
      } catch {
        // Fallback to plain JSON
      }
    }
  }
  if (res.headersSent || res.writableEnded) return;
  res.send(raw);
}

async function sendTextOrHtmlWithGzip(
  req: Request,
  res: Response,
  statusCode: number,
  body: string,
  contentType: string
): Promise<void> {
  if (res.headersSent || res.writableEnded) return;
  const buf = Buffer.from(body, 'utf8');
  if (!res.getHeader('Vary')) {
    safeSetHeader(res, 'Vary', 'Accept-Encoding');
  }
  safeSetHeader(res, 'Content-Type', contentType);
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (buf.length > 512) {
    if (/\bbr\b/i.test(acceptEncoding)) {
      try {
        const br = await brotliAsync(buf, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
        });
        if (res.headersSent || res.writableEnded) return;
        safeSetHeader(res, 'Content-Encoding', 'br');
        res.status(statusCode).send(br);
        return;
      } catch {
        // Fallback below
      }
    }
    if (/\bgzip\b/i.test(acceptEncoding)) {
      try {
        const gz = await gzipAsync(buf, { level: 6 });
        if (res.headersSent || res.writableEnded) return;
        safeSetHeader(res, 'Content-Encoding', 'gzip');
        res.status(statusCode).send(gz);
        return;
      } catch {
        // Fallback uncompressed
      }
    }
  }
  if (res.headersSent || res.writableEnded) return;
  res.status(statusCode).send(buf);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ADMIN_ROLES = new Set(['Editor', 'Admin', 'Super Admin']);

function normalizeAdminRole(rawRole: unknown): 'Editor' | 'Admin' | 'Super Admin' | null {
  if (typeof rawRole !== 'string') return null;
  const cleaned = rawRole.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (cleaned === 'editor') return 'Editor';
  if (cleaned === 'admin') return 'Admin';
  if (cleaned === 'super admin' || cleaned === 'superadmin') return 'Super Admin';
  return null;
}

interface VerifiedAdminUser {
  id: string;
  email: string;
  role: 'Editor' | 'Admin' | 'Super Admin';
  displayName: string;
  avatarUrl: string | null;
}

interface AuthenticatedRequest extends Request {
  adminUser?: VerifiedAdminUser;
}

const SUPER_ADMIN_ROOT_EMAILS = new Set(['prizeofdice@gmail.com', 'gbang618@gmail.com']);
const isRootSuperAdminEmail = (email: string | null | undefined) =>
  typeof email === 'string' && SUPER_ADMIN_ROOT_EMAILS.has(email.trim().toLowerCase());

interface PocketBaseRuntimeConfigSummary {
  configured: boolean;
  baseUrl: string;
  apiUrl: string;
  dashboardUrl: string;
  missingVars: string[];
}

function getPocketBaseConfigSummary(): PocketBaseRuntimeConfigSummary {
  const raw = (process.env.VITE_POCKETBASE_URL || process.env.PUBLIC_SITE_URL || '').trim();
  const normalized = raw.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  const explicitConfigured = Boolean((process.env.VITE_POCKETBASE_URL || '').trim());
  const effectiveBase = normalized || 'https://prizefordice.com';
  return {
    configured: explicitConfigured,
    baseUrl: effectiveBase,
    apiUrl: `${effectiveBase}/api/`,
    dashboardUrl: `${effectiveBase}/_/`,
    missingVars: explicitConfigured ? [] : ['VITE_POCKETBASE_URL'],
  };
}

const CLOUD_CACHE_TTL_MS = 120_000;
const SSR_CACHE_TTL_MS = 1_800_000;
const MAX_SSR_CACHE_ENTRIES = 250;
const MAX_SSE_CLIENTS = 500;
const MAX_CMS_SSE_CLIENTS_PER_IP = 8;
const SSE_MAX_BUFFERED_BYTES = 64 * 1024;

const pocketbaseAdminTokenCache = new Map<
  string,
  { user: VerifiedAdminUser; expiresAt: number }
>();

async function verifyPocketBaseAdminToken(token: string): Promise<VerifiedAdminUser | null> {
  const pbCfg = getPocketBaseConfigSummary();
  if (!pbCfg.configured || !token) return null;

  const cacheKey = crypto.createHash('sha256').update(token).digest('hex');
  const cached = pocketbaseAdminTokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  try {
    const resp = await fetch(`${pbCfg.baseUrl}/api/collections/admins/auth-refresh`, {
      method: 'POST',
      headers: {
        Authorization: token,
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) {
      pocketbaseAdminTokenCache.delete(cacheKey);
      return null;
    }
    const data = (await resp.json()) as {
      record?: {
        id?: string;
        email?: string;
        role?: string;
        displayName?: string;
        isActive?: boolean;
      };
    };
    const rec = data?.record;
    if (!rec || rec.isActive === false) return null;
    const role = normalizeAdminRole(rec.role);
    if (!role || !ALLOWED_ADMIN_ROLES.has(role)) return null;
    const user: VerifiedAdminUser = {
      id: String(rec.id || 'pb-admin'),
      email: String(rec.email || 'admin@prizefordice.com').toLowerCase(),
      role,
      displayName: String(rec.displayName || rec.email || 'PocketBase Admin'),
      avatarUrl: null,
    };
    if (pocketbaseAdminTokenCache.size > 200) {
      pocketbaseAdminTokenCache.clear();
    }
    pocketbaseAdminTokenCache.set(cacheKey, {
      user,
      expiresAt: Date.now() + 60_000,
    });
    return user;
  } catch {
    return null;
  }
}

async function verifyAdminBearerToken(
  token: string,
  _fanMembersFilePath?: string
): Promise<
  | { ok: true; user: VerifiedAdminUser }
  | {
      ok: false;
      status: number;
      body: Record<string, unknown>;
    }
> {
  if (!token) {
    return {
      ok: false,
      status: 401,
      body: {
        error: 'UNAUTHORIZED',
        message: 'Authentication token is empty.',
      },
    };
  }

  const sessionUser = verifyAdminKeySessionToken(token);
  if (sessionUser) {
    return { ok: true, user: sessionUser };
  }

  const pbUser = await verifyPocketBaseAdminToken(token);
  if (pbUser) {
    return { ok: true, user: pbUser };
  }

  return {
    ok: false,
    status: 401,
    body: {
      error: 'INVALID_SESSION',
      message: 'Session is invalid or expired. Please sign in again.',
    },
  };
}

interface StoredAdminKeyAuth {
  version: 1;
  salt: string;
  hash: string;
  createdAt: number;
  updatedAt: number;
}

let cachedWritableDataDir: string | null = null;
function resolveWritableDataDir(): string {
  if (cachedWritableDataDir) return cachedWritableDataDir;
  const defaultDir = path.resolve(__dirname, 'data');
  const rawEnvDir = (process.env.DATA_DIR || '').trim();
  if (rawEnvDir) {
    const candidate = path.resolve(rawEnvDir);
    try {
      mkdirSync(candidate, { recursive: true });
      accessSync(candidate, fsConstants.R_OK | fsConstants.W_OK);
      cachedWritableDataDir = candidate;
      return candidate;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.info(
        `[Server] DATA_DIR "${candidate}" is not writable in this environment (${msg}); using "${defaultDir}".`
      );
    }
  }
  try {
    mkdirSync(defaultDir, { recursive: true });
  } catch {
    // Will be surfaced on actual write if local directory is somehow unavailable
  }
  cachedWritableDataDir = defaultDir;
  return defaultDir;
}

function resolvePersistentAdminSessionSecret(): string {
  const fromEnv = (process.env.ADMIN_SESSION_SECRET || process.env.MEMBER_SESSION_SECRET || '').trim();
  if (fromEnv) return fromEnv;
  const fallbackDataDir = resolveWritableDataDir();
  const secretFile = path.resolve(fallbackDataDir, '.admin-session-secret');
  try {
    if (existsSync(secretFile)) {
      const existing = readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    mkdirSync(fallbackDataDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const RUNTIME_ADMIN_KEY_SECRET = resolvePersistentAdminSessionSecret();
const ADMIN_KEY_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const revokedAdminKeyTokens = new Map<string, number>();

function getConfiguredEnvAdminKey(): string {
  return (process.env.ADMIN_ACCESS_KEY || '').trim();
}

function verifyEnvAdminKey(candidate: string): boolean {
  const expected = getConfiguredEnvAdminKey();
  if (!expected || !candidate) return false;
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

async function hashAdminKeyWithSalt(adminKey: string): Promise<{ salt: string; hash: string }> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(adminKey, salt, 64);
  return { salt, hash: derived.toString('hex') };
}

async function verifyAdminKeyAgainstHash(
  adminKey: string,
  salt: string,
  expectedHexHash: string
): Promise<boolean> {
  if (!adminKey || !salt || !expectedHexHash) return false;
  try {
    const derived = await scryptAsync(adminKey, salt, 64);
    const expectedBuf = Buffer.from(expectedHexHash, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

function signAdminSessionToken(user: VerifiedAdminUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl || null,
      jti: crypto.randomBytes(8).toString('hex'),
      exp: Date.now() + ADMIN_KEY_TOKEN_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_ADMIN_KEY_SECRET)
    .update(payload)
    .digest('base64url');
  return `ak1.${payload}.${sig}`;
}

function signAdminKeySessionToken(): string {
  return signAdminSessionToken({
    id: 'admin-key',
    email: 'admin@prizefordice.com',
    role: 'Super Admin',
    displayName: 'Admin Key',
    avatarUrl: null,
  });
}

function revokeAdminKeySessionToken(token: string): void {
  if (!token || !token.startsWith('ak1.')) return;
  const now = Date.now();
  if (revokedAdminKeyTokens.size > 1000) {
    for (const [k, exp] of revokedAdminKeyTokens.entries()) {
      if (exp <= now) revokedAdminKeyTokens.delete(k);
    }
  }
  revokedAdminKeyTokens.set(token, now + ADMIN_KEY_TOKEN_TTL_MS);
}

function verifyAdminKeySessionToken(token: string): VerifiedAdminUser | null {
  if (!token || !token.startsWith('ak1.')) return null;
  const revokedUntil = revokedAdminKeyTokens.get(token);
  if (revokedUntil !== undefined) {
    if (Date.now() <= revokedUntil) return null;
    revokedAdminKeyTokens.delete(token);
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'ak1') return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_ADMIN_KEY_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      email?: string;
      role?: string;
      displayName?: string;
      avatarUrl?: string | null;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.sub === 'admin-key') {
      return {
        id: 'admin-key',
        email: 'admin@prizefordice.com',
        role: 'Super Admin',
        displayName: 'Admin Key',
        avatarUrl: null,
      };
    }
    const role = normalizeAdminRole(parsed.role);
    if (!role || !ALLOWED_ADMIN_ROLES.has(role)) return null;
    return {
      id: parsed.sub,
      email: parsed.email || 'admin@prizefordice.com',
      role,
      displayName: parsed.displayName || parsed.email || 'Admin User',
      avatarUrl: parsed.avatarUrl ?? null,
    };
  } catch {
    return null;
  }
}

function createRequireAdminRole(fanMembersFilePath: string) {
  return async function requireAdminRoleMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication token is required.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const keyUser = verifyAdminKeySessionToken(token);
    if (keyUser) {
      req.adminUser = keyUser;
      next();
      return;
    }

    if (token.startsWith('ak1.')) {
      res.status(401).json({
        error: 'INVALID_SESSION',
        message: 'Admin session expired or invalid. Please sign in again.',
      });
      return;
    }

    const result = await verifyAdminBearerToken(token, fanMembersFilePath);
    if (!result.ok) {
      res.status(result.status).json(result.body);
      return;
    }

    req.adminUser = result.user;
    next();
  };
}

function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.adminUser || req.adminUser.role !== 'Super Admin') {
    res.status(403).json({
      error: 'FORBIDDEN_SUPER_ADMIN',
      message: 'ต้องใช้สิทธิ์ระดับ Super Admin เท่านั้น',
    });
    return;
  }
  next();
}

const ALLOWED_UPLOAD_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};

const EXT_FALLBACK_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  svg: 'image/svg+xml',
};

function sanitizeBaseName(rawName: string): string {
  const withoutExt = rawName.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'media';
}

const FAN_UPLOAD_MIME_EXT: Record<string, { ext: string; kind: 'image' | 'video' }> = {
  'image/png': { ext: 'png', kind: 'image' },
  'image/jpeg': { ext: 'jpg', kind: 'image' },
  'image/jpg': { ext: 'jpg', kind: 'image' },
  'image/webp': { ext: 'webp', kind: 'image' },
  'video/mp4': { ext: 'mp4', kind: 'video' },
  'video/webm': { ext: 'webm', kind: 'video' },
};

function matchesMediaMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === 'mp4') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (ext === 'webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  return false;
}

const fanRateBuckets = new Map<string, number[]>();
const fanRateBucketExpiry = new Map<string, number>();
let lastRateBucketPruneAt = Date.now();
function pruneFanRateBuckets(now: number): void {
  lastRateBucketPruneAt = now;
  for (const [k, exp] of fanRateBucketExpiry.entries()) {
    if (exp <= now) {
      fanRateBucketExpiry.delete(k);
      fanRateBuckets.delete(k);
    }
  }
  while (fanRateBuckets.size > 10_000) {
    const oldestKey = fanRateBuckets.keys().next().value;
    if (!oldestKey) break;
    fanRateBuckets.delete(oldestKey);
    fanRateBucketExpiry.delete(oldestKey);
  }
}
function checkFanUploadRateLimit(key: string, maxRequests = 20, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  if (now - lastRateBucketPruneAt > 5 * 60 * 1000 || fanRateBuckets.size > 4000) {
    pruneFanRateBuckets(now);
  }
  const prev = fanRateBuckets.get(key) ?? [];
  const recent = prev.filter((ts) => now - ts < windowMs);
  fanRateBucketExpiry.set(key, now + windowMs);
  if (recent.length >= maxRequests) {
    fanRateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  fanRateBuckets.set(key, recent);
  return true;
}

function sanitizeFanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function isBlockedOutboundHost(rawHostname: string): boolean {
  const host = rawHostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:169.254.') ||
      host.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
  }
  return false;
}

async function readResponseBytesWithLimit(
  response: globalThis.Response,
  maxBytes: number
): Promise<Buffer | null> {
  const rawLen = response.headers.get('content-length');
  if (rawLen) {
    const parsedLen = Number.parseInt(rawLen, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      await response.body?.cancel().catch(() => {});
      return null;
    }
  }
  const body = response.body;
  if (!body) {
    const ab = await response.arrayBuffer();
    if (ab.byteLength === 0 || ab.byteLength > maxBytes) return null;
    return Buffer.from(ab);
  }
  const reader = body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(Buffer.from(value));
    }
  } catch {
    return null;
  }
  if (total === 0) return null;
  return Buffer.concat(chunks, total);
}

// ---------------------------------------------------------------------------
// Member & RBAC Account Storage (Local JSON Store + PocketBase Admin Session)
// ---------------------------------------------------------------------------

type MemberAuthProvider = 'email' | 'google' | 'x';
type RbacRole = 'Member' | 'Editor' | 'Admin' | 'Super Admin';

interface StoredFanMember {
  id: string;
  displayName: string;
  email: string;
  role?: RbacRole;
  provider?: MemberAuthProvider;
  googleUid?: string;
  googleEmail?: string;
  xUserId?: string;
  xUsername?: string;
  avatarUrl?: string;
  passwordHash: string;
  salt: string;
  recoveryHash?: string;
  recoverySalt?: string;
  lastRenamedAt?: number;
  updatedAt?: number;
  createdAt: number;
}

interface VerifiedMemberUser {
  id: string;
  displayName: string;
  email: string;
  provider?: MemberAuthProvider;
  googleEmail?: string;
  xUsername?: string;
  linkedProviders?: MemberAuthProvider[];
  avatarUrl?: string;
  lastRenamedAt?: number;
  nextRenameAt?: number;
  hasRecoveryKey?: boolean;
  createdAt: number;
}

interface MemberRequest extends Request {
  memberUser?: VerifiedMemberUser;
  memberToken?: string;
}

const RUNTIME_MEMBER_SECRET =
  (process.env.MEMBER_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const revokedMemberTokens = new Map<string, number>();
const MEMBER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RENAME_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const MEMBER_SESSION_COOKIE = 'pfd_member_session';

function revokeMemberToken(token: string): void {
  if (!token) return;
  const now = Date.now();
  if (revokedMemberTokens.size > 5000) {
    for (const [k, exp] of revokedMemberTokens.entries()) {
      if (exp <= now) revokedMemberTokens.delete(k);
    }
    while (revokedMemberTokens.size >= 10_000) {
      const oldestKey = revokedMemberTokens.keys().next().value;
      if (!oldestKey) break;
      revokedMemberTokens.delete(oldestKey);
    }
  }
  revokedMemberTokens.set(token, now + MEMBER_TOKEN_TTL_MS);
}

function toPublicMemberUser(member: StoredFanMember): VerifiedMemberUser {
  const nextRenameAt =
    typeof member.lastRenamedAt === 'number'
      ? member.lastRenamedAt + RENAME_COOLDOWN_MS
      : undefined;
  const linkedSet = new Set<MemberAuthProvider>();
  if (member.provider === 'x' || member.xUserId) {
    linkedSet.add('x');
  }
  if (member.provider === 'google' || member.googleUid) {
    linkedSet.add('google');
  }
  if (
    member.provider === 'email' ||
    !member.provider ||
    Boolean(member.passwordHash && member.salt)
  ) {
    if (!member.email.endsWith('@x.prizefordice.local') || Boolean(member.passwordHash && member.salt)) {
      linkedSet.add('email');
    }
  }
  if (linkedSet.size === 0) {
    linkedSet.add(member.provider || 'email');
  }

  return {
    id: member.id,
    displayName: member.displayName,
    email: member.email,
    provider: member.provider || 'email',
    googleEmail: member.googleEmail,
    xUsername: member.xUsername,
    linkedProviders: Array.from(linkedSet),
    avatarUrl: member.avatarUrl,
    lastRenamedAt: member.lastRenamedAt,
    nextRenameAt:
      nextRenameAt && nextRenameAt > Date.now() ? nextRenameAt : undefined,
    hasRecoveryKey: Boolean(member.recoveryHash && member.recoverySalt),
    createdAt: member.createdAt,
  };
}

function signMemberToken(user: VerifiedMemberUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      displayName: user.displayName,
      provider: user.provider || 'email',
      createdAt: user.createdAt,
      exp: Date.now() + MEMBER_TOKEN_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_MEMBER_SECRET)
    .update(payload)
    .digest('base64url');
  return `m1.${payload}.${sig}`;
}

function verifyMemberToken(token: string): VerifiedMemberUser | null {
  if (!token) return null;
  const revokedUntil = revokedMemberTokens.get(token);
  if (revokedUntil !== undefined) {
    if (Date.now() <= revokedUntil) return null;
    revokedMemberTokens.delete(token);
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'm1') return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_MEMBER_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      email?: string;
      displayName?: string;
      provider?: MemberAuthProvider;
      createdAt?: number;
      exp?: number;
    };
    if (!parsed.sub || !parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return {
      id: parsed.sub,
      email: parsed.email,
      displayName: parsed.displayName || parsed.email,
      provider: parsed.provider || 'email',
      createdAt: parsed.createdAt || Date.now(),
    };
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        map[k] = decodeURIComponent(v);
      } catch {
        map[k] = v;
      }
    }
  }
  return map;
}

function extractMemberToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const t = authHeader.slice('Bearer '.length).trim();
    if (t) return t;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  return cookies[MEMBER_SESSION_COOKIE] || null;
}

function setMemberSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].includes('https'));
  const parts = [
    `${MEMBER_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(MEMBER_TOKEN_TTL_MS / 1000)}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearMemberSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].includes('https'));
  const parts = [
    `${MEMBER_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

const cloudJsonCache = new Map<string, { data: unknown; fetchedAt: number }>();
const inFlightCloudReads = new Map<string, Promise<unknown>>();
const inFlightCloudBgRefresh = new Set<string>();
const fileWriteQueues = new Map<string, Promise<unknown>>();
const fileMutationLocks = new Map<string, Promise<unknown>>();
const cmsSseClients = new Set<Response>();
const cmsSseClientsByIp = new Map<string, Set<Response>>();
const removeCmsSseClient = (res: Response, ip?: string) => {
  cmsSseClients.delete(res);
  if (ip) {
    const bucket = cmsSseClientsByIp.get(ip);
    if (bucket) {
      bucket.delete(res);
      if (bucket.size === 0) cmsSseClientsByIp.delete(ip);
    }
  }
};

async function withFileLock<T>(filePath: string, fn: () => Promise<T>): Promise<T> {
  const prev = fileMutationLocks.get(filePath) ?? Promise.resolve();
  const resultPromise = prev.catch(() => undefined).then(fn);
  const tail = resultPromise.then(
    () => {
      if (fileMutationLocks.get(filePath) === tail) {
        fileMutationLocks.delete(filePath);
      }
    },
    () => {
      if (fileMutationLocks.get(filePath) === tail) {
        fileMutationLocks.delete(filePath);
      }
    }
  );
  fileMutationLocks.set(filePath, tail);
  return resultPromise;
}

interface SsrHtmlCacheEntry extends SerializedPayloadCache {
  statusCode: number;
  contentType: string;
  linkHeader: string;
}

let cmsResponseCache: SerializedPayloadCache | null = null;
let cmsLiteResponseCache: SerializedPayloadCache | null = null;
let cmsTranslationsResponseCache: SerializedPayloadCache | null = null;
let cmsVersionResponseCache: SerializedPayloadCache | null = null;
let galleryResponseCache: SerializedPayloadCache | null = null;
let inFlightCmsBuild: Promise<SerializedPayloadCache> | null = null;
let inFlightCmsLiteBuild: Promise<SerializedPayloadCache> | null = null;
let inFlightCmsTranslationsBuild: Promise<SerializedPayloadCache> | null = null;
let inFlightCmsVersionBuild: Promise<SerializedPayloadCache> | null = null;
let inFlightGalleryBuild: Promise<SerializedPayloadCache> | null = null;
const ssrHtmlCache = new Map<string, SsrHtmlCacheEntry>();
const inFlightSsrBuilds = new Map<string, Promise<SsrHtmlCacheEntry | null>>();
const seoTextResponseCache = new Map<string, SerializedPayloadCache>();

function invalidateCmsResponseCaches(): void {
  cmsResponseCache = null;
  cmsLiteResponseCache = null;
  cmsTranslationsResponseCache = null;
  cmsVersionResponseCache = null;
  galleryResponseCache = null;
  ssrHtmlCache.clear();
  seoTextResponseCache.clear();
}

function broadcastCmsEvent(eventName: string, payload: unknown) {
  if (cmsSseClients.size === 0) return;
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of cmsSseClients) {
    if (client.writableEnded || client.destroyed || client.writableLength > SSE_MAX_BUFFERED_BYTES) {
      cmsSseClients.delete(client);
      try {
        if (!client.destroyed) client.destroy();
      } catch {
        // ignore
      }
      continue;
    }
    try {
      client.write(frame);
    } catch {
      cmsSseClients.delete(client);
    }
  }
}

const DEFAULT_WEBSITE_SOCIAL_LINKS = [
  { label: 'TikTok', handle: 'PRIZEFORDICE', url: 'https://www.tiktok.com/@PRIZEFORDICE' },
  { label: 'X', handle: 'PRIZEFORDICE', url: 'https://x.com/PRIZEFORDICE' },
];

const LEGACY_WEBSITE_BANNER_LOGOS = new Set([
  '/assets/aistudio/WEBSITEBK-Photoroom_f41ea50a.png',
  '/assets/aistudio/WEBSITEWT-Photoroom_3e750556.png',
]);
const DEFAULT_MAIN_WEBSITE_LOGO = '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';
const LEGACY_SAMPLE_GALLERY_IDS = new Set(['gal-1', 'gal-2', 'gal-3', 'gal-4', 'gal-5', 'gal-6']);

function isLegacyLocalImageAsset(raw: string): boolean {
  const clean = raw.trim().split('?')[0].split('#')[0];
  if (!clean) return false;
  if (clean === DEFAULT_MAIN_WEBSITE_LOGO) return false;
  if (LEGACY_WEBSITE_BANNER_LOGOS.has(clean)) return true;
  if (clean.startsWith('/src/assets/images/')) return true;
  return false;
}

function normalizeLegacyImageInValue(val: unknown): { value: unknown; changed: boolean } {
  if (typeof val === 'string') {
    if (isLegacyLocalImageAsset(val)) {
      return { value: DEFAULT_MAIN_WEBSITE_LOGO, changed: true };
    }
    return { value: val, changed: false };
  }
  if (Array.isArray(val)) {
    let anyChanged = false;
    const mapped = val.map((item) => {
      const res = normalizeLegacyImageInValue(item);
      if (res.changed) anyChanged = true;
      return res.value;
    });
    return { value: anyChanged ? mapped : val, changed: anyChanged };
  }
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    let anyChanged = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'thumbnailUrl' && typeof v === 'string' && /^https?:\/\//i.test(v)) {
        out[k] = v;
        continue;
      }
      const res = normalizeLegacyImageInValue(v);
      if (res.changed) anyChanged = true;
      out[k] = res.value;
    }
    return { value: anyChanged ? out : val, changed: anyChanged };
  }
  return { value: val, changed: false };
}

function migrateLegacyCmsState(state: Record<string, unknown>): Record<string, unknown> {
  let nextState = state;

  const settings = state.siteSettings;
  if (settings && typeof settings === 'object' && !Array.isArray(settings)) {
    const sObj = { ...(settings as Record<string, unknown>) };
    let settingsChanged = false;
    const links = Array.isArray(sObj.socialLinks) ? (sObj.socialLinks as Array<Record<string, unknown>>) : null;
    if (links && links.length > 0) {
      const isRemovedPrizeSocial = (l: Record<string, unknown>) => {
        const url = typeof l?.url === 'string' ? l.url.toLowerCase() : '';
        const handle = typeof l?.handle === 'string' ? l.handle.toLowerCase() : '';
        return (
          url.includes('facebook.com/prizefordice') ||
          url.includes('instagram.com/prizefordice') ||
          handle === 'prizefordice_th'
        );
      };
      const isArtistOnly = links.every((l) => {
        const handle = typeof l?.handle === 'string' ? l.handle.toLowerCase() : '';
        return handle.includes('dice.sonray') || handle.includes('dice_sonray');
      });
      if (isArtistOnly) {
        sObj.socialLinks = DEFAULT_WEBSITE_SOCIAL_LINKS;
        settingsChanged = true;
      } else {
        const cleaned = links.filter((l) => !isRemovedPrizeSocial(l));
        if (cleaned.length !== links.length) {
          sObj.socialLinks = cleaned;
          settingsChanged = true;
        }
      }
    }

    const rawLogo = typeof sObj.websiteLogo === 'string' ? sObj.websiteLogo.trim() : '';
    if (!rawLogo || LEGACY_WEBSITE_BANNER_LOGOS.has(rawLogo) || isLegacyLocalImageAsset(rawLogo)) {
      sObj.websiteLogo = DEFAULT_MAIN_WEBSITE_LOGO;
      settingsChanged = true;
    }

    const rawArtistLogo = typeof sObj.artistLogo === 'string' ? sObj.artistLogo.trim() : '';
    if (!rawArtistLogo || isLegacyLocalImageAsset(rawArtistLogo)) {
      sObj.artistLogo = DEFAULT_MAIN_WEBSITE_LOGO;
      settingsChanged = true;
    }

    for (const legacyKey of ['preLaunchEnabled', 'countdownTargetIso', 'countdownDashMode'] as const) {
      if (legacyKey in sObj) {
        delete sObj[legacyKey];
        settingsChanged = true;
      }
    }

    if (settingsChanged) {
      nextState = { ...nextState, siteSettings: sObj };
    }
  }

  for (const cmsKey of [
    'banners',
    'todayUpdates',
    'dicePicks',
    'news',
    'schedules',
    'communitySchedules',
    'works',
    'workCategoryBlocks',
    'artists',
    'diceCategoryBlocks',
    'spotlights',
    'prizeGuide',
    'siteSettings',
  ] as const) {
    if (cmsKey in nextState) {
      const normalized = normalizeLegacyImageInValue(nextState[cmsKey]);
      if (normalized.changed) {
        nextState = { ...nextState, [cmsKey]: normalized.value };
      }
    }
  }

  if (Array.isArray(nextState.galleryItems)) {
    const stripped = (nextState.galleryItems as Array<Record<string, unknown>>).filter(
      (item) => item && !LEGACY_SAMPLE_GALLERY_IDS.has(String(item.id || ''))
    );
    if (stripped.length !== nextState.galleryItems.length) {
      nextState = { ...nextState, galleryItems: stripped };
    }
  }

  if (nextState.prizeGuide && typeof nextState.prizeGuide === 'object' && !Array.isArray(nextState.prizeGuide)) {
    const pg = { ...(nextState.prizeGuide as Record<string, unknown>) };
    let pgChanged = false;
    if (pg.showDocumentary !== false || pg.documentaryButtonLabel || pg.documentaryUrl) {
      pg.showDocumentary = false;
      pg.documentaryButtonLabel = '';
      pg.documentaryUrl = '';
      pg.documentaryMembersImage = '';
      pgChanged = true;
    }
    if (Array.isArray(pg.banners)) {
      const nextBanners = (pg.banners as Array<Record<string, unknown>>).filter(
        (b) => b && b.id !== 'pg-gallery' && b.href !== '/gallery'
      );
      if (nextBanners.length !== pg.banners.length) {
        pg.banners = nextBanners;
        pgChanged = true;
      }
    }
    if (pgChanged) {
      nextState = { ...nextState, prizeGuide: pg };
    }
  }

  if (Array.isArray(nextState.megaColumns)) {
    let colsChanged = false;
    const nextCols = (nextState.megaColumns as Array<Record<string, unknown>>).map((col) => {
      if (!col || !Array.isArray(col.links)) return col;
      const filteredLinks = (col.links as Array<Record<string, unknown>>).filter((lnk) => {
        const id = String(lnk?.id || '');
        const href = String(lnk?.href || '').toLowerCase();
        return id !== 'mm-w-documentary' && !href.includes('documentary.prizefordice.com');
      });
      if (filteredLinks.length !== col.links.length) {
        colsChanged = true;
        return { ...col, links: filteredLinks };
      }
      return col;
    });
    if (colsChanged) {
      nextState = { ...nextState, megaColumns: nextCols };
    }
  }

  if (Array.isArray(nextState.homepageSections)) {
    nextState = {
      ...nextState,
      homepageSections: (nextState.homepageSections as Array<Record<string, unknown>>)
        .filter((sec) => sec && sec.id !== 'little-galaxy' && sec.id !== 'news')
        .map((sec, idx) => ({ ...sec, order: idx + 1 })),
    };
  }

  if (Array.isArray(nextState.diceCategoryBlocks)) {
    nextState = {
      ...nextState,
      diceCategoryBlocks: (nextState.diceCategoryBlocks as Array<Record<string, unknown>>).filter(
        (b) => b && b.slug !== 'gallery' && b.href !== '/gallery'
      ),
    };
  }

  if (Array.isArray(nextState.todayUpdates)) {
    nextState = {
      ...nextState,
      todayUpdates: (nextState.todayUpdates as Array<Record<string, unknown>>).map((tu) =>
        tu &&
        (tu.linkUrl === '/gallery' ||
          tu.linkUrl === '/news' ||
          tu.linkUrl === '/blog' ||
          (typeof tu.linkUrl === 'string' &&
            (tu.linkUrl.startsWith('/news/') ||
              tu.linkUrl.startsWith('/blog/') ||
              tu.linkUrl.startsWith('/blog?') ||
              /blog\.prizefordice\.com/i.test(tu.linkUrl))))
          ? { ...tu, linkUrl: '/schedule' }
          : tu
      ),
    };
  }

  if (Array.isArray(nextState.menus)) {
    const cleanedMenus = (nextState.menus as Array<Record<string, unknown>>)
      .filter(
        (m) =>
          m &&
          typeof m === 'object' &&
          m.id &&
          m.id !== 'nav-blog' &&
          m.id !== 'nav-news' &&
          m.href !== '/blog' &&
          m.href !== '/news' &&
          !(typeof m.href === 'string' && /blog\.prizefordice\.com/i.test(m.href))
      )
      .map((m, idx) => ({
        ...m,
        order: typeof m.order === 'number' && Number.isFinite(m.order) ? m.order : idx + 1,
        isVisible: m.isVisible !== false,
      }))
      .sort((a, b) => Number(a.order ?? 99) - Number(b.order ?? 99));
    nextState = { ...nextState, menus: cleanedMenus };
  }

  if (Array.isArray(nextState.spotlights)) {
    nextState = {
      ...nextState,
      spotlights: (nextState.spotlights as Array<Record<string, unknown>>).filter(
        (sp) =>
          sp &&
          sp.targetSection !== '/blog' &&
          sp.targetSection !== '/news' &&
          !(
            typeof sp.targetSection === 'string' &&
            (sp.targetSection.startsWith('/news/') ||
              sp.targetSection.startsWith('/blog/') ||
              sp.targetSection.startsWith('/blog?') ||
              /blog\.prizefordice\.com/i.test(sp.targetSection))
          )
      ),
    };
  }

  if (Array.isArray(nextState.megaMenuColumns)) {
    const cleanedColumns = (nextState.megaMenuColumns as Array<Record<string, unknown>>).map((col) => {
      if (!col || !Array.isArray(col.links)) return col;
      const filteredLinks = (col.links as Array<Record<string, unknown>>)
        .filter(
          (lnk) =>
            lnk &&
            lnk.id !== 'mm-all-social-update' &&
            lnk.href !== '/social-update' &&
            lnk.id !== 'mm-ext-fansub' &&
            lnk.href !== '/extension/fansub' &&
            lnk.id !== 'mm-d-gallery' &&
            lnk.href !== '/gallery' &&
            lnk.id !== 'mm-p-galaxy' &&
            lnk.href !== '/little-galaxy' &&
            lnk.id !== 'mm-all-little-galaxy' &&
            lnk.id !== 'mm-all-memory-chain' &&
            lnk.href !== '/memory-chain' &&
            lnk.id !== 'mm-all-universe' &&
            lnk.href !== '/universe' &&
            lnk.id !== 'mm-exp-news' &&
            lnk.href !== '/news' &&
            lnk.id !== 'mm-exp-blog' &&
            lnk.href !== '/blog' &&
            lnk.id !== 'mm-p-fanchant' &&
            String(lnk.href || '').trim() !== '/fanchant' &&
            !(
              typeof lnk.href === 'string' &&
              (lnk.href.startsWith('/blog/') || /blog\.prizefordice\.com/i.test(lnk.href))
            ) &&
            !(col.id === 'col-works' && (lnk.id === 'mm-w-fansub' || lnk.href === '/fansub'))
        )
        .map((lnk) => {
          if (lnk.id === 'mm-p-fansub' || lnk.href === '/fansub' || lnk.href === '/extension/fansub') {
            return { ...lnk, href: 'https://fansub.prizefordice.com' };
          }
          if (
            lnk.id === 'mm-w-dicetube' ||
            /^https?:\/\/dicetube\.prizefordice\.com(?:\/.*)?$/i.test(String(lnk.href || '').trim())
          ) {
            return { ...lnk, href: '/dicetube' };
          }
          return lnk;
        });

      const nextCol =
        col.id === 'col-prize' && col.href === '/little-galaxy'
          ? { ...col, href: '/prize-guide' }
          : col;

      if (col.id === 'col-prize') {
        const hasGiveAwayLink = filteredLinks.some(
          (lnk) =>
            lnk.id === 'mm-p-giveaway' ||
            String(lnk.href || '').toLowerCase() === '/giveaway'
        );
        if (!hasGiveAwayLink) {
          const giveawayLink = {
            id: 'mm-p-giveaway',
            label: 'GiveAway',
            href: '/GiveAway',
            isVisible: true,
          };
          const fansubIdx = filteredLinks.findIndex(
            (lnk) =>
              lnk.id === 'mm-p-fansub' ||
              String(lnk.href || '').includes('fansub.prizefordice.com')
          );
          if (fansubIdx >= 0) {
            filteredLinks.splice(fansubIdx, 0, giveawayLink);
          } else {
            filteredLinks.push(giveawayLink);
          }
        }
        const hasFansubLink = filteredLinks.some(
          (lnk) =>
            lnk.id === 'mm-p-fansub' ||
            String(lnk.href || '').includes('fansub.prizefordice.com')
        );
        if (!hasFansubLink) {
          filteredLinks.push({
            id: 'mm-p-fansub',
            label: 'FANSUB',
            href: 'https://fansub.prizefordice.com',
            isVisible: true,
          });
        }
      }
      if (col.id === 'col-all-pages') {
        const hasDocumentary = filteredLinks.some(
          (lnk) =>
            lnk.id === 'mm-all-documentary' ||
            String(lnk.href || '').includes('documentary.prizefordice.com')
        );
        if (!hasDocumentary) {
          const docEntry = {
            id: 'mm-all-documentary',
            label: 'สารคดีน้องไดซ์',
            href: 'https://documentary.prizefordice.com',
            isVisible: true,
          };
          const dicetubeIdx = filteredLinks.findIndex((lnk) => lnk.id === 'mm-all-dicetube');
          if (dicetubeIdx >= 0) {
            filteredLinks.splice(dicetubeIdx + 1, 0, docEntry);
          } else {
            filteredLinks.push(docEntry);
          }
        }
      }
      return {
        ...nextCol,
        links: filteredLinks,
      };
    });
    nextState = { ...nextState, megaMenuColumns: cleanedColumns };
  }

  for (const artistKey of ['artists', 'artistMembers'] as const) {
    const rawList = nextState[artistKey];
    if (Array.isArray(rawList)) {
      let artistsChanged = false;
      const normalized = (rawList as Array<Record<string, unknown>>).map((member) => {
        if (!member || typeof member !== 'object') return member;
        const id = typeof member.id === 'string' ? member.id : '';
        const tag = typeof member.hashtag === 'string' ? member.hashtag.trim() : '';
        if (tag === '#OTTOsippavich' || (id === 'mem-otto' && !tag)) {
          artistsChanged = true;
          return { ...member, hashtag: '#OTTOsippavitch' };
        }
        if (tag === '#FRAMEthanannat' || tag === '#FRAMEthanapat' || (id === 'mem-frame' && !tag)) {
          artistsChanged = true;
          return { ...member, hashtag: '#FRAMEtanannat' };
        }
        return member;
      });
      if (artistsChanged) {
        nextState = { ...nextState, [artistKey]: normalized };
      }
    }
  }

  return nextState;
}

function hasMeaningfulJsonData(val: unknown): boolean {
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val && typeof val === 'object' && Object.keys(val as Record<string, unknown>).length > 0);
}

async function readLocalJsonFallback<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readCloudBackedJson<T>(
  filePath: string,
  fallback: T,
  options?: { bypassCache?: boolean }
): Promise<T> {
  const cloudKey = path.basename(filePath);
  const now = Date.now();
  const cached = cloudJsonCache.get(cloudKey);
  if (!options?.bypassCache && cached && now - cached.fetchedAt < CLOUD_CACHE_TTL_MS) {
    return cached.data as T;
  }

  const inflightKey = `${cloudKey}:${options?.bypassCache ? 'fresh' : 'cached'}`;
  const existingPromise = inFlightCloudReads.get(inflightKey);
  if (existingPromise) {
    return existingPromise as Promise<T>;
  }

  const task = readLocalJsonFallback<T>(filePath, fallback)
    .then((localData) => {
      cloudJsonCache.set(cloudKey, { data: localData, fetchedAt: Date.now() });
      return localData;
    })
    .finally(() => {
      inFlightCloudReads.delete(inflightKey);
    });

  inFlightCloudReads.set(inflightKey, task);
  return task;
}

async function writeLocalJsonOnly(filePath: string, data: unknown): Promise<void> {
  const cloudKey = path.basename(filePath);
  const compact =
    cloudKey === 'little-galaxy.json' ||
    cloudKey === 'translation-cache.json' ||
    cloudKey === 'fan-gallery-backup.json';
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(
    tmpPath,
    compact ? JSON.stringify(data) : JSON.stringify(data, null, 2),
    'utf8'
  );
  await fs.rename(tmpPath, filePath);
}

async function relayCmsStateToPeer(state: unknown): Promise<void> {
  const remoteBase = (process.env.REMOTE_CMS_SYNC_URL || '').trim().replace(/\/+$/, '');
  const secret = (process.env.CMS_SYNC_SECRET || '').trim();
  if (!remoteBase || !secret) return;
  try {
    const parsed = new URL(remoteBase);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
    const res = await fetch(`${parsed.origin}/backend/cms/relay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-PFD-Sync-Secret': secret,
        'X-PFD-Relay-Hop': '1',
      },
      body: JSON.stringify(state),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn(`[cms-relay] Peer push returned HTTP ${res.status} from ${parsed.origin}`);
    }
  } catch (err) {
    console.warn(`[cms-relay] Peer push failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function relayUploadedMediaToPeer(
  safeKey: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> {
  const remoteBase = (process.env.REMOTE_CMS_SYNC_URL || '').trim().replace(/\/+$/, '');
  const secret = (process.env.CMS_SYNC_SECRET || '').trim();
  if (!remoteBase || !secret || !safeKey || buffer.length === 0 || buffer.length > MEDIA_MAX_BYTES) return;
  try {
    const parsed = new URL(remoteBase);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
    const res = await fetch(`${parsed.origin}/backend/cms/relay-media`, {
      method: 'POST',
      headers: {
        'Content-Type': mimeType || 'application/octet-stream',
        'X-PFD-Sync-Secret': secret,
        'X-PFD-Relay-Hop': '1',
        'X-PFD-Media-Key': encodeURIComponent(safeKey),
      },
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      console.warn(`[cms-relay-media] Peer push returned HTTP ${res.status} for ${safeKey}`);
    }
  } catch (err) {
    console.warn(
      `[cms-relay-media] Peer push failed for ${safeKey}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

async function fetchPocketBaseCmsSnapshotServer(
  baseUrl: string
): Promise<{ data: Record<string, unknown>; meta: Record<string, number> } | null> {
  const cleanBase = baseUrl.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  if (!cleanBase) return null;

  const fetchCollection = async (collection: string, query: string): Promise<Array<Record<string, unknown>>> => {
    try {
      const res = await fetch(`${cleanBase}/api/collections/${collection}/records?${query}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { items?: unknown };
      return Array.isArray(json?.items) ? (json.items as Array<Record<string, unknown>>) : [];
    } catch {
      return [];
    }
  };

  const fetchCollectionNullable = async (
    collection: string,
    query: string
  ): Promise<Array<Record<string, unknown>> | null> => {
    try {
      const res = await fetch(`${cleanBase}/api/collections/${collection}/records?${query}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { items?: unknown };
      return Array.isArray(json?.items) ? (json.items as Array<Record<string, unknown>>) : null;
    } catch {
      return null;
    }
  };

  const maxTsOf = (items: Array<Record<string, unknown>>): number => {
    let max = 0;
    for (const item of items) {
      const ts = typeof item.updated === 'string' ? Date.parse(item.updated) : 0;
      if (Number.isFinite(ts) && ts > max) max = ts;
    }
    return max;
  };

  const [settingsItems, sectionsItems, bannersItems, announcementsItems, schedulesItems, newsItems, campaignsItems, navItems] =
    await Promise.all([
      fetchCollection('site_settings', 'perPage=10'),
      fetchCollection('homepage_sections', 'perPage=50&sort=order'),
      fetchCollection('banners', 'perPage=50&sort=order'),
      fetchCollectionNullable('announcements', 'perPage=200&sort=order,-created'),
      fetchCollection('schedules', 'perPage=200&sort=-date'),
      fetchCollection('news', 'perPage=100&sort=order,-created'),
      fetchCollection('campaigns', 'perPage=250&sort=order'),
      fetchCollection('navigation', 'perPage=100&sort=order'),
    ]);

  const data: Record<string, unknown> = {};
  const meta: Record<string, number> = {};
  let hasAny = false;

  const mainSettings = settingsItems.find((r) => r.settingKey === 'main');
  if (mainSettings) {
    hasAny = true;
    const settingsTs = maxTsOf([mainSettings]);
    const pbMetaRaw =
      mainSettings.metaTimestamps && typeof mainSettings.metaTimestamps === 'object' && !Array.isArray(mainSettings.metaTimestamps)
        ? (mainSettings.metaTimestamps as Record<string, unknown>)
        : {};
    for (const [k, v] of Object.entries(pbMetaRaw)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) meta[k] = v;
    }
    if (mainSettings.payload && typeof mainSettings.payload === 'object' && !Array.isArray(mainSettings.payload)) {
      for (const [pk, pv] of Object.entries(mainSettings.payload as Record<string, unknown>)) {
        if (!ALLOWED_CMS_KEYS.has(pk)) continue;
        data[pk] = pv;
        if (!(pk in meta) && settingsTs > 0) meta[pk] = settingsTs;
      }
    }
    if (mainSettings.translations && typeof mainSettings.translations === 'object') {
      data.cmsTranslations = mainSettings.translations;
      if (settingsTs > (meta.cmsTranslations || 0)) meta.cmsTranslations = settingsTs;
    }
    if (mainSettings.notificationCenter && typeof mainSettings.notificationCenter === 'object') {
      data.notificationCenter = mainSettings.notificationCenter;
      if (settingsTs > (meta.notificationCenter || 0)) meta.notificationCenter = settingsTs;
    }
    if (settingsTs > (meta.siteSettings || 0) && 'siteSettings' in data) {
      meta.siteSettings = settingsTs;
    }
  }

  if (sectionsItems.length > 0) {
    hasAny = true;
    data.homepageSections = sectionsItems.map((raw) => ({
      id: raw.sectionId,
      title: raw.title,
      description: raw.description || '',
      visible: raw.visible !== false,
      order: Number(raw.order || 1),
    }));
    const ts = maxTsOf(sectionsItems);
    if (ts > 0) meta.homepageSections = ts;
  }

  if (bannersItems.length > 0) {
    hasAny = true;
    data.banners = bannersItems.map((raw) => ({
      id: raw.bannerId,
      image: raw.image,
      imageAlt: raw.imageAlt || '',
      linkUrl: raw.linkUrl || '',
      platformName: raw.platformName || '',
      order: Number(raw.order || 1),
      isActive: raw.isActive !== false,
    }));
    const ts = maxTsOf(bannersItems);
    if (ts > 0) meta.banners = ts;
  }

  if (announcementsItems !== null) {
    if (announcementsItems.length > 0) hasAny = true;
    const todayRows: Array<Record<string, unknown>> = [];
    const noticeRows: Array<Record<string, unknown>> = [];
    const changelogRows: Array<Record<string, unknown>> = [];
    const todayUpdates: unknown[] = [];
    const systemNotices: unknown[] = [];
    const changelogEntries: unknown[] = [];
    for (const raw of announcementsItems) {
      const extra =
        raw.extraJson && typeof raw.extraJson === 'object' ? (raw.extraJson as Record<string, unknown>) : {};
      if (raw.kind === 'today_update') {
        todayRows.push(raw);
        todayUpdates.push({
          ...extra,
          id: raw.itemId,
          title: raw.title,
          summary: raw.summary,
          image: raw.image,
          linkUrl: raw.linkUrl,
          publishedDate: raw.publishedDate,
        });
      } else if (raw.kind === 'system_notice') {
        noticeRows.push(raw);
        systemNotices.push({
          ...extra,
          id: raw.itemId,
          type: raw.noticeType || 'update',
          severity: raw.severity || 'info',
          title: raw.title,
          titleEn: raw.titleEn,
          summary: raw.summary,
          summaryEn: raw.summaryEn,
          date: raw.publishedDate,
          isPinned: Boolean(raw.isPinned),
          isVisible: raw.isVisible !== false,
        });
      } else if (raw.kind === 'changelog') {
        changelogRows.push(raw);
        changelogEntries.push({
          ...extra,
          id: raw.itemId,
          title: raw.title,
          titleEn: raw.titleEn,
          date: raw.publishedDate,
          isVisible: raw.isVisible !== false,
        });
      }
    }
    if (todayUpdates.length > 0 || (meta.todayUpdates || 0) > 0) {
      hasAny = true;
      data.todayUpdates = todayUpdates;
      const ts = maxTsOf(todayRows);
      if (ts > (meta.todayUpdates || 0)) meta.todayUpdates = ts;
    }
    if (systemNotices.length > 0) {
      data.systemNotices = systemNotices;
      const ts = maxTsOf(noticeRows);
      if (ts > (meta.systemNotices || 0)) meta.systemNotices = ts;
    }
    if (changelogEntries.length > 0) {
      data.changelogEntries = changelogEntries;
      const ts = maxTsOf(changelogRows);
      if (ts > (meta.changelogEntries || 0)) meta.changelogEntries = ts;
    }
  }

  if (schedulesItems.length > 0) {
    hasAny = true;
    data.schedules = schedulesItems.map((raw) => {
      const extra =
        raw.extraJson && typeof raw.extraJson === 'object' ? (raw.extraJson as Record<string, unknown>) : {};
      return {
        ...extra,
        id: raw.scheduleId,
        title: raw.title,
        date: raw.date,
        endDate: raw.endDate || undefined,
        startTime: raw.startTime || '',
        endTime: raw.endTime || undefined,
        timeDisplay: raw.timeDisplay || '',
        location: raw.location || '',
        eventType: raw.eventType || 'event',
        accessType: raw.accessType || 'open',
        description: raw.description || '',
        relatedArtist: raw.relatedArtist || 'DICE',
        posterImage: raw.posterImage || undefined,
        status: typeof extra.status === 'string' && extra.status ? extra.status : raw.status || 'Confirmed',
      };
    });
    const ts = maxTsOf(schedulesItems);
    if (ts > 0) meta.schedules = ts;
  }

  if (newsItems.length > 0) {
    hasAny = true;
    data.news = newsItems.map((raw) => {
      const extra =
        raw.extraJson && typeof raw.extraJson === 'object' ? (raw.extraJson as Record<string, unknown>) : {};
      return {
        ...extra,
        id: raw.articleId,
        slug: raw.slug,
        title: raw.title,
        description: raw.description || '',
        content: Array.isArray(raw.content) ? raw.content : [],
        category: raw.category || 'News',
        status: raw.status || 'published',
        placement: raw.placement || 'auto',
        order: Number(raw.order || 1),
        coverImage: raw.coverImage || undefined,
        author: raw.author || 'PRIZE FOR DICE',
        publishedAt: raw.publishedAt || '',
        displayDate: raw.displayDate || '',
        sourceUrl: raw.sourceUrl || undefined,
        seoTitle: raw.seoTitle || undefined,
        seoDescription: raw.seoDescription || undefined,
        likesCount: Number(raw.likesCount || 0),
        viewsCount: Number(raw.viewsCount || 0),
      };
    });
    const ts = maxTsOf(newsItems);
    if (ts > 0) meta.news = ts;
  }

  if (campaignsItems.length > 0) {
    hasAny = true;
    const kindToCmsKey: Record<string, string> = {
      dice_pick: 'dicePicks',
      work: 'works',
      work_block: 'workCategoryBlocks',
      artist: 'artists',
      artist_fact: 'artistFacts',
      dice_block: 'diceCategoryBlocks',
      faq: 'faqs',
      chart: 'charts',
      live_counter: 'liveCounters',
    };
    const buckets: Record<string, unknown[]> = {};
    const bucketRows: Record<string, Array<Record<string, unknown>>> = {};
    for (const raw of campaignsItems) {
      const extra =
        raw.extraJson && typeof raw.extraJson === 'object' ? (raw.extraJson as Record<string, unknown>) : {};
      const kind = String(raw.kind || '');
      if (kind === 'prize_guide') {
        data.prizeGuide = extra;
        const ts = maxTsOf([raw]);
        if (ts > 0) meta.prizeGuide = ts;
      } else if (kind in kindToCmsKey) {
        const cmsKey = kindToCmsKey[kind];
        const cleanId =
          typeof extra.id === 'string' && extra.id
            ? extra.id
            : String(raw.campaignId || '').replace(`${kind}:`, '');
        if (!buckets[cmsKey]) {
          buckets[cmsKey] = [];
          bucketRows[cmsKey] = [];
        }
        buckets[cmsKey].push({ ...extra, id: cleanId });
        bucketRows[cmsKey].push(raw);
      }
    }
    for (const [cmsKey, list] of Object.entries(buckets)) {
      if (list.length > 0) {
        data[cmsKey] = list;
        const ts = maxTsOf(bucketRows[cmsKey] || []);
        if (ts > 0) meta[cmsKey] = ts;
      }
    }
  }

  if (navItems.length > 0) {
    hasAny = true;
    const menus: unknown[] = [];
    const spotlights: unknown[] = [];
    const menuRows: Array<Record<string, unknown>> = [];
    const spotlightRows: Array<Record<string, unknown>> = [];
    for (const raw of navItems) {
      const extra =
        raw.extraJson && typeof raw.extraJson === 'object' ? (raw.extraJson as Record<string, unknown>) : {};
      if (raw.kind === 'spotlight') {
        spotlightRows.push(raw);
        spotlights.push({ ...extra, id: raw.navId });
      } else {
        menuRows.push(raw);
        menus.push({
          ...extra,
          id: raw.navId,
          label: raw.label,
          href: raw.href || '/',
          order: Number(raw.order || 1),
          isVisible: raw.isVisible !== false,
          hasMegaMenu: Boolean(raw.hasMegaMenu),
        });
      }
    }
    if (menus.length > 0) {
      data.menus = menus;
      const ts = maxTsOf(menuRows);
      if (ts > 0) meta.menus = ts;
    }
    if (spotlights.length > 0) {
      data.spotlights = spotlights;
      const ts = maxTsOf(spotlightRows);
      if (ts > 0) meta.spotlights = ts;
    }
  }

  return hasAny ? { data, meta } : null;
}

async function writeJsonAtomic(
  filePath: string,
  data: unknown,
  options?: { skipRelay?: boolean; backgroundCloudSync?: boolean }
): Promise<boolean> {
  const previousTask = fileWriteQueues.get(filePath) ?? Promise.resolve();
  const nextTask = previousTask
    .catch(() => {})
    .then(async (): Promise<boolean> => {
      const cloudKey = path.basename(filePath);
      await writeLocalJsonOnly(filePath, data);
      cloudJsonCache.set(cloudKey, { data, fetchedAt: Date.now() });
      if (cloudKey === 'cms-state.json' || cloudKey === 'fan-gallery-backup.json') {
        invalidateCmsResponseCaches();
      }

      if (cloudKey === 'cms-state.json') {
        const obj =
          data && typeof data === 'object' && !Array.isArray(data)
            ? (data as Record<string, unknown>)
            : {};
        broadcastCmsEvent('cms_updated', {
          _updatedAt: obj._updatedAt ?? Date.now(),
          _meta: obj._meta ?? {},
        });
        if (!options?.skipRelay) {
          void relayCmsStateToPeer(data);
        }
      }

      return true;
    });

  const cleanupTask = nextTask.finally(() => {
    if (fileWriteQueues.get(filePath) === cleanupTask) {
      fileWriteQueues.delete(filePath);
    }
  });
  fileWriteQueues.set(filePath, cleanupTask);
  return nextTask;
}

async function readFanMembersFile(
  filePath: string,
  options?: { bypassCache?: boolean }
): Promise<StoredFanMember[]> {
  const parsed = await readCloudBackedJson<unknown>(filePath, [], options);
  return Array.isArray(parsed) ? (parsed as StoredFanMember[]) : [];
}

function createRequireMemberSession(fanMembersFile: string) {
  return async function requireMemberSession(
    req: MemberRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const token = extractMemberToken(req);
    if (!token) {
      res.status(401).json({
        error: 'MEMBER_AUTH_REQUIRED',
        message: 'กรุณาสมัครสมาชิกหรือเข้าสู่ระบบ พี่ไพรซ์ (PRIZE) ก่อนใช้งาน',
      });
      return;
    }
    const decoded = verifyMemberToken(token);
    if (!decoded) {
      res.status(401).json({
        error: 'MEMBER_SESSION_INVALID',
        message: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
      });
      return;
    }

    const members = await readFanMembersFile(fanMembersFile);
    const stored = members.find((m) => m.id === decoded.id);
    if (!stored) {
      res.status(401).json({
        error: 'MEMBER_NOT_FOUND',
        message: 'ไม่พบบัญชีสมาชิก กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
      });
      return;
    }

    req.memberUser = toPublicMemberUser(stored);
    req.memberToken = token;
    next();
  };
}

function generateRecoveryCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

async function hashSecretValue(value: string): Promise<{ hash: string; salt: string }> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(value, salt, 64);
  return { hash: derived.toString('hex'), salt };
}

async function verifySecretValue(value: string, hash: string, salt: string): Promise<boolean> {
  if (!hash || !salt) return false;
  const candidateBuf = await scryptAsync(value, salt, 64);
  const storedBuf = Buffer.from(hash, 'hex');
  return candidateBuf.length === storedBuf.length && crypto.timingSafeEqual(candidateBuf, storedBuf);
}


function resolveAppBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured;
  }
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].split(',')[0].trim()) ||
    req.protocol ||
    'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

function resolveOAuthBaseUrl(req: Request): string {
  const forwardedHostRaw = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(forwardedHostRaw)
    ? forwardedHostRaw[0]
    : forwardedHostRaw;
  const hostCandidate = (forwardedHost || req.headers.host || '').split(',')[0].trim();
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].split(',')[0].trim()) ||
    req.protocol ||
    'https';

  if (
    hostCandidate &&
    !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(hostCandidate) &&
    !hostCandidate.endsWith('.internal')
  ) {
    const safeProto = hostCandidate.endsWith('.run.app') ? 'https' : proto;
    return `${safeProto}://${hostCandidate}`;
  }
  return resolveAppBaseUrl(req);
}

const xOAuthStates = new Map<
  string,
  { codeVerifier: string; redirectUri: string; openerOrigin: string; expiresAt: number }
>();
const emailOtpResetMap = new Map<string, { otpHash: string; otpSalt: string; expiresAt: number }>();

const ORPHAN_UPLOAD_FALLBACK_ASSETS: Array<{ match: RegExp; target: string }> = [
  { match: /\bdice-[a-f0-9]+\.mp4$/i, target: 'DICE_a9f512bd.mp4' },
  { match: /yt_teachme/i, target: 'TEACHME300K_4729778a.mp4' },
  { match: /\.(png|jpg|jpeg|webp|avif|gif)$/i, target: 'PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png' },
  { match: /.*/, target: 'PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png' },
];


// ---------------------------------------------------------------------------
// Spam & NSFW / Adult Content Moderation
// ---------------------------------------------------------------------------

const SPAM_OR_EXPLICIT_PATTERNS: RegExp[] = [
  /https?:\/\//i,
  /www\.[a-z0-9-]+\.[a-z]{2,}/i,
  /\b(t\.me|line\.me|bit\.ly|tinyurl|casino|betting|slot|baccarat|พนัน|บาคาร่า|เว็บตรง|สล็อต|เครดิตฟรี|ขายบริการ|18\+|nsfw|porn|xxx|hentai|onlyfans|nude)\b/i,
  /(.)\1{39,}/,
];

function detectTextSpamOrAdultKeyword(text: string): string | null {
  for (const rx of SPAM_OR_EXPLICIT_PATTERNS) {
    if (rx.test(text)) {
      return 'ข้อความหรือชื่อไฟล์มีคำต้องห้าม ลิงก์โฆษณา หรือรูปแบบสแปมที่ไม่อนุญาต';
    }
  }
  return null;
}

interface ModerationRecord {
  recentHashes: { hash: string; memberId: string; uploadedAt: number }[];
  lastUploadByMember: Record<string, number>;
  recentTitlesByMember: Record<string, { title: string; at: number }[]>;
}

async function readModerationFile(
  filePath: string,
  options?: { bypassCache?: boolean }
): Promise<ModerationRecord> {
  const parsed = await readCloudBackedJson<Partial<ModerationRecord>>(filePath, {}, options);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return {
      recentHashes: Array.isArray(parsed.recentHashes) ? parsed.recentHashes : [],
      lastUploadByMember:
        parsed.lastUploadByMember && typeof parsed.lastUploadByMember === 'object'
          ? parsed.lastUploadByMember
          : {},
      recentTitlesByMember:
        parsed.recentTitlesByMember && typeof parsed.recentTitlesByMember === 'object'
          ? parsed.recentTitlesByMember
          : {},
    };
  }
  return { recentHashes: [], lastUploadByMember: {}, recentTitlesByMember: {} };
}

async function runGeminiModeration(params: {
  mediaBuffer?: Buffer;
  mimeType?: string;
  textSummary: string;
}): Promise<{ ok: true; aiModerated: boolean } | { ok: false; status: number; error: string; message: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const availableModels = getAvailableGeminiModels();
  if (!apiKey || availableModels.length === 0) {
    return { ok: true, aiModerated: false };
  }

  try {
    const ai = getGeminiClient(apiKey);

    const parts: Array<
      | { text: string }
      | { inlineData: { data: string; mimeType: string } }
    > = [
      {
        text:
          'You are a strict community safety moderator for a K-POP/T-POP music fan gallery (DICE). ' +
          'Inspect the provided media and/or text. Flag ANY nudity, sexually explicit/NSFW/pornographic/lingerie-explicit content, graphic gore/violence, self-harm, hate speech, or spam/gambling/scam advertisement. ' +
          `Context text: ${params.textSummary}`,
      },
    ];

    if (params.mediaBuffer && params.mimeType && params.mediaBuffer.length <= 18 * 1024 * 1024) {
      parts.push({
        inlineData: {
          data: params.mediaBuffer.toString('base64'),
          mimeType: params.mediaBuffer ? params.mimeType : 'image/jpeg',
        },
      });
    }

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    for (const modelName of availableModels) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isSafe: { type: Type.BOOLEAN },
                isNsfwOrExplicit: { type: Type.BOOLEAN },
                isSpam: { type: Type.BOOLEAN },
                reasonTh: { type: Type.STRING },
              },
              required: ['isSafe', 'isNsfwOrExplicit', 'isSpam', 'reasonTh'],
            },
          },
        });
        break;
      } catch (modelErr) {
        noteGeminiModelCooldown(modelName, modelErr);
        if (!isGeminiQuotaError(modelErr)) {
          return { ok: true, aiModerated: false };
        }
      }
    }

    if (!response) {
      return { ok: true, aiModerated: false };
    }

    const blockReason = (response as unknown as {
      promptFeedback?: { blockReason?: string };
      candidates?: Array<{ finishReason?: string }>;
    }).promptFeedback?.blockReason;
    const finishReason = (response as unknown as {
      candidates?: Array<{ finishReason?: string }>;
    }).candidates?.[0]?.finishReason;

    if (
      blockReason === 'SAFETY' ||
      blockReason === 'PROHIBITED_CONTENT' ||
      finishReason === 'SAFETY' ||
      finishReason === 'PROHIBITED_CONTENT'
    ) {
      return {
        ok: false,
        status: 422,
        error: 'MODERATION_NSFW_REJECTED',
        message: 'ตรวจพบเนื้อหาหรือภาพที่ไม่เหมาะสม/อนาจาร ระบบไม่อนุญาตให้อัปโหลด',
      };
    }

    let parsed: {
      isSafe?: boolean;
      isNsfwOrExplicit?: boolean;
      isSpam?: boolean;
      reasonTh?: string;
    } = {};
    try {
      parsed = JSON.parse(response.text || '{}') as typeof parsed;
    } catch {
      return { ok: true, aiModerated: false };
    }

    if (parsed.isSafe === false || parsed.isNsfwOrExplicit || parsed.isSpam) {
      const reason =
        parsed.reasonTh?.trim() ||
        (parsed.isNsfwOrExplicit
          ? 'ตรวจพบเนื้อหาหรือภาพที่ไม่เหมาะสม/อนาจาร ระบบไม่อนุญาตให้อัปโหลด'
          : 'ตรวจพบข้อความหรือสื่อที่เข้าข่ายสแปม ระบบไม่อนุญาตให้อัปโหลด');
      return {
        ok: false,
        status: 422,
        error: parsed.isNsfwOrExplicit ? 'MODERATION_NSFW_REJECTED' : 'MODERATION_SPAM_REJECTED',
        message: reason,
      };
    }

    return { ok: true, aiModerated: true };
  } catch {
    return { ok: true, aiModerated: false };
  }
}

const LOCKED_SITE_COPYRIGHT = 'Copyright © 2026 prizefordice.com. All Rights Reserved.';

const ALLOWED_CMS_KEYS = new Set([
  'banners',
  'todayUpdates',
  'dicePicks',
  'news',
  'schedules',
  'communitySchedules',
  'works',
  'workCategoryBlocks',
  'diceCategoryBlocks',
  'galleryItems',
  'fanGalleryItems',
  'galleryAlbums',
  'artists',
  'artistFacts',
  'charts',
  'liveCounters',
  'trends',
  'menus',
  'megaColumns',
  'spotlights',
  'fanbases',
  'siteSettings',
  'homepageSections',
  'prizeGuide',
  'pageOverrides',
  'customBlocks',
  'cmsTranslations',
  'faqs',
  'systemNotices',
  'changelogEntries',
  'notificationCenter',
]);

const SUPPORTED_TRANSLATE_LANGS = new Map<string, string>([
  ['th', 'Thai'],
  ['en', 'English'],
  ['zh', 'Simplified Chinese'],
  ['ja', 'Japanese'],
  ['ko', 'Korean'],
  ['id', 'Indonesian'],
  ['vi', 'Vietnamese'],
  ['ms', 'Malay'],
]);

async function readCmsStateFile(
  filePath: string,
  options?: { bypassCache?: boolean }
): Promise<Record<string, unknown>> {
  const parsed = await readCloudBackedJson<unknown>(filePath, {}, options);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return migrateLegacyCmsState(parsed as Record<string, unknown>);
  }
  return {};
}

async function readFanGalleryBackup(
  filePath: string,
  options?: { bypassCache?: boolean }
): Promise<Array<Record<string, unknown>>> {
  const parsed = await readCloudBackedJson<unknown>(filePath, [], options);
  return Array.isArray(parsed)
    ? (parsed.filter((item) => item && typeof item === 'object') as Array<Record<string, unknown>>)
    : [];
}

function mergeFanGalleryArrays(
  primary: unknown,
  backup: Array<Record<string, unknown>>
): Array<Record<string, unknown>> {
  const primaryList = Array.isArray(primary)
    ? (primary.filter((item) => item && typeof item === 'object') as Array<Record<string, unknown>>)
    : [];
  const seen = new Set<string>();
  const merged: Array<Record<string, unknown>> = [];
  for (const item of [...primaryList, ...backup]) {
    const id = typeof item.id === 'string' ? item.id : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push(item);
  }
  return merged;
}

async function syncUploadSubdirBidirectional(dirA: string, dirB: string): Promise<void> {
  const copyMissing = async (srcDir: string, dstDir: string) => {
    const entries = await fs.readdir(srcDir, { withFileTypes: true }).catch(() => []);
    for (const ent of entries) {
      const srcPath = path.join(srcDir, ent.name);
      const dstPath = path.join(dstDir, ent.name);
      if (ent.isDirectory()) {
        await fs.mkdir(dstPath, { recursive: true }).catch(() => {});
        await copyMissing(srcPath, dstPath);
      } else if (ent.isFile() && !existsSync(dstPath)) {
        await fs.copyFile(srcPath, dstPath).catch(() => {});
      }
    }
  };
  await copyMissing(dirA, dirB);
  await copyMissing(dirB, dirA);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  const backendAdmissionGate = new ConcurrencyGate(
    Math.max(100, Number(process.env.MAX_CONCURRENT_API_REQUESTS) || 500),
    0
  );
  app.use(serverMetrics.middleware());
  app.use((req: Request, res: Response, next: NextFunction) => {
    safeSetHeader(res, 'X-Content-Type-Options', 'nosniff');
    safeSetHeader(res, 'X-DNS-Prefetch-Control', 'off');
    safeSetHeader(res, 'X-Permitted-Cross-Domain-Policies', 'none');
    safeSetHeader(res, 'Referrer-Policy', 'strict-origin-when-cross-origin');
    safeSetHeader(res, 'Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (req.secure || fwdProto === 'https') {
      safeSetHeader(res, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    if (
      req.path.startsWith('/backend/') &&
      !req.path.startsWith('/backend/health') &&
      req.path !== '/backend/cms/stream' &&
      req.path !== '/backend/campaigns/with-dice-with-love/stream'
    ) {
      const slot = backendAdmissionGate.tryAcquire();
      if (!slot) {
        safeSetHeader(res, 'Retry-After', '2');
        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.status(503).json({ error: 'SERVER_BUSY', retryAfterSec: 2 });
        return;
      }
      res.once('finish', slot.release);
      res.once('close', slot.release);
    }
    next();
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/backend/health') {
      next();
      return;
    }
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, '');
    const forwardedProtos = String(req.headers['x-forwarded-proto'] || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const rawForwardedProto = forwardedProtos[0] || '';
    const rawForwardedSsl = String(req.headers['x-forwarded-ssl'] || '').trim().toLowerCase();
    const rawForwardedPort = String(req.headers['x-forwarded-port'] || '').trim();
    const rawCfVisitor = String(req.headers['cf-visitor'] || '').toLowerCase();
    const isBehindHttpsProxy =
      req.secure ||
      forwardedProtos.includes('https') ||
      rawForwardedSsl === 'on' ||
      rawForwardedPort === '443' ||
      rawCfVisitor.includes('"scheme":"https"');
    if (
      rawHost === 'www.prizefordice.com' ||
      (rawHost === 'prizefordice.com' && rawForwardedProto === 'http' && !isBehindHttpsProxy)
    ) {
      const targetUrl = `https://prizefordice.com${req.originalUrl || '/'}`;
      res.redirect(301, targetUrl);
      return;
    }
    next();
  });
  // 10 Little Wishes uses the same shared tree as the original campaign.
  const wishAssets = new Map<string,{at:number,data:Buffer,mime:string}>();
  // Share one compression job per public buffer. Never compress an event stream or an owner response.
  const packedWishes=new WeakMap<Buffer,Promise<Buffer>>();
  async function sendWishBuffer(req:Request,res:Response,mime:string,data:Buffer){
    res.set('Content-Type',mime);
    if(data.length<1024||!/^((?:text|application)\/(?:css|javascript|html|json)|image\/svg\+xml)(?:;|$)/i.test(mime)){
      res.send(data);return;
    }
    res.vary('Accept-Encoding');
    if(!req.get('Accept-Encoding')||req.acceptsEncodings('gzip','identity')!=='gzip'){
      res.send(data);return;
    }
    let job=packedWishes.get(data);
    if(!job){
      job=gzipAsync(data,{level:4}).catch(()=>data);
      packedWishes.set(data,job);
    }
    const packed=await job;
    if(res.destroyed)return;
    if(packed.length<data.length)res.set('Content-Encoding','gzip').send(packed);
    else res.send(data);
  }
  // Coalesce identical public snapshots/deltas. Never share private writes or cookies.
  type WishPage = {status:number,data:Buffer,frame?:Buffer,next?:string,count?:number,active?:boolean,rollover?:Buffer};
  // Keep upstream concurrency bounded independently for reads and writes.
  function wishPool(limit:number,capacity:number){
    let running=0;
    const waiting:Array<()=>void>=[];
    return async function<T>(job:()=>Promise<T>):Promise<T>{
      if(running>=limit){
        if(waiting.length>=capacity)throw new Error('queue full');
        await new Promise<void>(resolve=>waiting.push(resolve));
      }else running++;
      try{return await job()}
      finally{const resume=waiting.shift();if(resume)resume();else running--}
    };
  }
  const readSlot=wishPool(12,512),writeSlot=wishPool(20,2048);
  // One shared clock for the room. No polling or disk activity when empty.
  let pulse:Promise<void>|undefined;
  function nextPulse(){
    if(!pulse)pulse=new Promise<void>(resolve=>setTimeout(()=>{pulse=undefined;resolve()},1500));
    return pulse;
  }
  const wishPages = new Map<string,Promise<WishPage>>();
  function wishPage(after:string):Promise<WishPage>{
    const prior=wishPages.get(after);
    if(prior)return prior;
    const call=readSlot(async():Promise<WishPage>=>{
      const url=new URL('https://ten-little-wishes-pfd.prize-for-di-1906.chatgpt.site/api/wishes');
      url.searchParams.set('after',after);
      for(let attempt=0;;attempt++){
        try{
          const result=await fetch(url,{redirect:'error',method:'GET',signal:AbortSignal.timeout(3700)});
          const data=Buffer.from(await result.arrayBuffer());
          if(!/^application\/json(;|$)/i.test(result.headers.get('content-type')||''))throw Error('Invalid response');
          if(!result.ok){
            if(!attempt&&result.status>=500&&!result.headers.has('retry-after')&&data.length<512&&
               !data.toString().includes('maintenance'))throw Error('Retry read');
            return {status:result.status,data};
          }
          const {rows,tree,current}=JSON.parse(data.toString());
          if(!Array.isArray(rows)||!Number.isSafeInteger(tree)||!Number.isSafeInteger(current))throw Error('Invalid snapshot');
          const cursor=rows.length?rows[rows.length-1].revision:after.split('-').pop();
          return {status:200,data,active:tree===current,count:rows.length,next:'t'+tree+'-'+cursor,
            rollover:current>tree?Buffer.from('event: rollover\ndata: '+JSON.stringify({tree,current})+'\n\n'):undefined,
            frame:Buffer.from('data: '+JSON.stringify({rows,tree})+'\n\n')};
        }catch(err){
          if(attempt)throw err;
          await new Promise(resolve=>setTimeout(resolve,180+Math.random()*200));
        }
      }
    });
    if(wishPages.size<560)wishPages.set(after,call);
    const expire=()=>{if(wishPages.get(after)===call)wishPages.delete(after)};
    call.then(result=>{if(result.status===200&&(result.data.length<8192||wishPages.size<=32))setTimeout(expire,350);else expire()},expire);
    return call;
  }
  type WishAsset={at:number,data:Buffer,mime:string};
  const wishDownloads=new Map<string,Promise<WishAsset>>();
  async function wishAsset(route:string,key:string){
    const prior=wishDownloads.get(key);
    if(prior)return prior;
    const get=(async()=>{
      const url=new URL('https://ten-little-wishes-pfd.prize-for-di-1906.chatgpt.site');
      url.pathname=route;
      const result=await fetch(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12000)});
      if(!result.ok)throw Error('Campaign asset unavailable');
      return {at:Date.now(),mime:result.headers.get('content-type')||'',data:Buffer.from(await result.arrayBuffer())};
    })();
    if(wishDownloads.size<64)wishDownloads.set(key,get);
    try{
      const obj=await get;
      // The public shell has no user data. Collapse a burst of first visits for one second.
      if(route!=='/admin-panel'){
        if(wishAssets.size>=64&&!wishAssets.has(key))wishAssets.delete(wishAssets.keys().next().value!);
        wishAssets.set(key,obj);
      }
      return obj;
    }finally{wishDownloads.delete(key)}
  }
  const wishJson = express.raw({type:'application/json',limit:5000,inflate:false});
  const wishBudget = {minute:0,posts:0,streams:0};
  const wishStreamsByIp = new Map<string, number>();
  const MAX_WISH_STREAMS_PER_IP = 16;
  app.use('/HNY2027', (req: Request,res: Response,next: NextFunction) => {
    res.set({'Cache-Control':'private, no-store','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'none'; base-uri 'none'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self'; media-src https://ten-little-wishes-pfd.prize-for-di-1906.chatgpt.site/media/love-song.mp3; frame-ancestors 'none'",
      'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'});
    if(req.method!=='POST')return next();
    const origin=req.get('origin'),site=req.get('sec-fetch-site');
    if((origin && origin!=='https://prizefordice.com')||(site && site!=='same-origin')){
      res.status(403).json({error:'origin'});return;
    }
    if(!req.is('application/json')){res.status(415).json({error:'json'});return;}
    const minute=Math.floor(Date.now()/60000);
    if(wishBudget.minute!==minute){wishBudget.minute=minute;wishBudget.posts=0;}
    if(++wishBudget.posts>2400){
      res.status(429).set('Retry-After','60').json({error:'limited',retry:60});return;
    }
    wishJson(req,res,(err?:any)=>{
      if(!err)return next();
      res.status(err.status===413?413:err.status===415?415:400).json({error:'payload'});
    });
  }, async (req: Request,res: Response) => {
    if (!req.originalUrl.startsWith('/HNY2027/')) {
      res.redirect(307, '/HNY2027/');
      return;
    }
    const route = req.path;
    if(route==='/admin/'&&req.method==='GET'){res.redirect(302,'/HNY2027/admin');return;}
    if(route==='/admin'&&(req.method==='GET'||req.method==='HEAD')){
      res.set('X-Robots-Tag','noindex, nofollow');
      try {
        // Only the public sign-in shell is proxied here. No identity headers or cookies are forwarded.
        const page=await wishAsset('/admin-panel','/admin-panel-v22');
        res.type('html').send(page.data);
      }catch{res.status(503).send('หน้าจัดการยังไม่พร้อม กรุณาลองอีกครั้ง');}
      return;
    }
    if(route==='/api/admin-session'||route==='/api/moderate'){
      if(req.method!=='POST'||req.get('origin')!=='https://prizefordice.com'||
        req.get('x-wish-admin')!=='1'||!Buffer.isBuffer(req.body)){
        res.status(403).json({error:'forbidden'});return;
      }
      const token=(req.headers.cookie||'').match(/(?:^|;\s*)__Secure-hnyOwner=([a-f0-9]{64})(?:;|$)/)?.[1];
      const session=route==='/api/admin-session';
      if(!token&&!session){res.status(403).json({error:'signin'});return;}
      const authority='https://ten-little-wishes-pfd.prize-for-di-1906.chatgpt.site';
      const headers:Record<string,string>={'Content-Type':'application/json','Origin':authority,'X-Wish-Admin':'1'};
      if(token)headers['X-Wish-Session']=token;
      try {
        const result=await writeSlot(()=>fetch(authority+route,{
          method:'POST',redirect:'error',headers,body:req.body,signal:AbortSignal.timeout(8900)
        }));
        const opts={path:'/HNY2027/api',secure:true,httpOnly:true,sameSite:'strict' as const};
        if(result.ok&&session){
          const reply=await result.json() as {session?:string,closed?:boolean};
          if(reply.session&&/^[a-f0-9]{64}$/.test(reply.session)){
            res.cookie('__Secure-hnyOwner',reply.session,{...opts,maxAge:1800000});
          }else if(reply.closed)res.clearCookie('__Secure-hnyOwner',opts);
        }else{
          await result.body?.cancel();
          if(result.status===403)res.clearCookie('__Secure-hnyOwner',opts);
          if(result.ok)wishPages.clear();
        }
        res.status(result.status).json({ok:result.ok});
      }catch{res.status(502).json({error:'offline'});}
      return;
    }
    const api = route.startsWith('/api/');
    const post = req.method === 'POST';
    const read = req.method === 'GET' || req.method === 'HEAD';
    const stream = route === '/api/stream';
    // Keep campaign photographs and fonts across visits. Never cache the live feed.
    const media = route.startsWith('/media/') || route.startsWith('/type/');
    const version=typeof req.query.v==='string' && /^\d{1,5}$/.test(req.query.v)?req.query.v:'';
    const assetKey = version ? route + '?v=' + version : route;
    const maxAge = media ? (version || route.startsWith('/type/') ? 604800 : 3600) :
      route === '/' || route === '/index.html' ? 0 : 300;
    if (api) {
      if (!(post ? ['/api/remove','/api/wishes'].includes(route) : read && (stream || route==='/api/wishes'))) {
        res.sendStatus(405); return;
      }
      if(post&&!Buffer.isBuffer(req.body)){res.status(400).json({error:'payload'});return;}
      if(req.query.after!==undefined&&(typeof req.query.after!=='string'||!/^(?:t[1-9]\d{0,15}-)?\d{1,16}$/.test(req.query.after))){
        res.status(400).json({error:'cursor'});return;
      }
      if(stream&&wishBudget.streams>=2200){
        res.status(429).set('Retry-After','5').json({error:'busy'});return;
      }
      if(stream){
        const streamIp = req.ip || req.socket?.remoteAddress || 'unknown';
        const ipCount = wishStreamsByIp.get(streamIp) || 0;
        if(ipCount>=MAX_WISH_STREAMS_PER_IP){
          res.status(429).set('Retry-After','5').json({error:'too_many_streams'});return;
        }
      }
      res.set({'Cache-Control':'private, no-store, no-transform','X-Accel-Buffering':'no'});
    } else {
      if (!read || !/^\/(?:index\.html|(?:garden|canopy|camera|scene|tree|horizon|shared|grove|moderate)\.js|style\.css|(?:media|type)\/[a-z0-9-]+\.(?:webp|woff2|svg|txt))?$/.test(route)) {
        res.sendStatus(404); return;
      }
      if(maxAge)res.set('Cache-Control','public, max-age=' + maxAge);
      const hit = wishAssets.get(assetKey);
      if (hit && Date.now()-hit.at < Math.min(maxAge||1,3600)*1000) {
        await sendWishBuffer(req,res,hit.mime,hit.data);return;
      }
    }
    const target = new URL('https://ten-little-wishes-pfd.prize-for-di-1906.chatgpt.site');
    target.pathname = route;
    if (api) target.searchParams.set('after',String(req.query.after || '0'));
    const controller = new AbortController();
    const streamIpKey = stream ? (req.ip || req.socket?.remoteAddress || 'unknown') : '';
    if(stream){
      wishBudget.streams++;
      wishStreamsByIp.set(streamIpKey, (wishStreamsByIp.get(streamIpKey) || 0) + 1);
    }
    const timer = stream?undefined:setTimeout(()=>controller.abort(),8900);
    res.once('close',()=>controller.abort());
    try {
      if(!api){
        const obj=await wishAsset(route,assetKey);
        await sendWishBuffer(req,res,obj.mime,obj.data);return;
      }
      if(api&&!post){
        let after=String(req.query.after||'0');
        if(!stream){
          const page=await wishPage(after);
          res.status(page.status);await sendWishBuffer(req,res,'application/json; charset=utf-8',page.data);return;
        }
        // All readers at one revision share a single query and encoded event.
        const until=Date.now()+22000+Math.random()*12000;
        let heartbeat=0;
        while(!controller.signal.aborted&&Date.now()<until){
          const page=await wishPage(after);
          if(controller.signal.aborted||res.destroyed)return;
          // A tree can fill completely between pulses. Send one compact event,
          // not a full archive to every subscriber immediately before switching.
          if(page.rollover){
            if(!res.headersSent)res.type('text/event-stream');
            res.end(page.rollover);return;
          }
          if(!page.active||!page.frame||!page.next){
            if(res.headersSent)res.end();
            else if(page.status===200)res.status(409).json({error:'refresh'});
            else res.status(page.status).type('application/json').send(page.data);
            return;
          }
          if(!res.headersSent){
            res.type('text/event-stream');res.flushHeaders();
            res.write('retry: 2000\n: connected\n\n');
          }
          if(page.count||Date.now()>=heartbeat){
            after=page.next;
            heartbeat=Date.now()+5900;
            if(res.writableLength>262144){res.end();return}
            res.write(page.frame);
          }
          if(page.count!==400)await nextPulse();
        }
        if(!res.destroyed)res.end('event: renew\ndata: {}\n\n');
        return;
      }
      // Bound concurrent writes. Never retry a POST in the proxy.
      const result=await writeSlot(async()=>{
        if(controller.signal.aborted)throw Error('Cancelled');
        return fetch(target,{method:'POST',redirect:'error',signal:controller.signal,
          headers:{'Content-Type':'application/json'},body:req.body});
      });
      const mime = result.headers.get('content-type') || '';
      if (api && !/^(application\/json|text\/event-stream)(;|$)/i.test(mime)) throw Error('Invalid response');
      if (!api && !result.ok) {res.sendStatus(result.status);return;}
      res.status(result.status).set('Content-Type',mime);
      const retry=result.headers.get('retry-after');
      if(retry&&/^\d{1,3}$/.test(retry))res.set('Retry-After',retry);
      if(result.ok)wishPages.delete("0");
      const data=Buffer.from(await result.arrayBuffer());
      res.send(data);
    } catch {
      if (!res.headersSent&&!res.destroyed) res.status(502).set('Cache-Control','no-store').json({error:'offline'});
      else res.end();
    } finally {
      clearTimeout(timer);
      if(stream){
        wishBudget.streams = Math.max(0, wishBudget.streams - 1);
        const remaining = (wishStreamsByIp.get(streamIpKey) || 1) - 1;
        if(remaining<=0)wishStreamsByIp.delete(streamIpKey);
        else wishStreamsByIp.set(streamIpKey, remaining);
      }
    }
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    const cleanReqPath = (req.path || '/').replace(/\/+$/, '') || '/';
    if (
      cleanReqPath === '/fansub' ||
      cleanReqPath.startsWith('/fansub/') ||
      cleanReqPath === '/extension/fansub' ||
      cleanReqPath.startsWith('/extension/fansub/')
    ) {
      res.redirect(302, 'https://fansub.prizefordice.com');
      return;
    }
    next();
  });
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = (process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';
  const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
  const fanUploadsDir = path.resolve(uploadsDir, 'fan-gallery');
  const fanAvatarsDir = path.resolve(uploadsDir, 'fan-avatars');
  const dataDir = resolveWritableDataDir();
  const dataUploadsDir = path.resolve(dataDir, 'uploads');
  const dataFanUploadsDir = path.resolve(dataUploadsDir, 'fan-gallery');
  const dataFanAvatarsDir = path.resolve(dataUploadsDir, 'fan-avatars');
  const aistudioAssetsDir = path.resolve(__dirname, 'public', 'assets', 'aistudio');
  const cmsStateFile = path.resolve(dataDir, 'cms-state.json');
  const fanGalleryBackupFile = path.resolve(dataDir, 'fan-gallery-backup.json');
  const fanMembersFile = path.resolve(dataDir, 'fan-members.json');
  const galleryCommentsFile = path.resolve(dataDir, 'gallery-comments.json');
  const moderationFile = path.resolve(dataDir, 'fan-moderation.json');
  const translationCacheFile = path.resolve(dataDir, 'translation-cache.json');
  const galaxyFile = path.resolve(dataDir, 'little-galaxy.json');
  const contactMessagesFile = path.resolve(dataDir, 'contact-messages.json');
  const analyticsFile = path.resolve(dataDir, 'site-analytics.json');
  const adminAuditLogFile = path.resolve(dataDir, 'admin-audit-log.json');
  const clientErrorsFile = path.resolve(dataDir, 'client-errors.json');
  const diceChartFile = path.resolve(dataDir, 'dice-chart.json');
  const mvCounterFile = path.resolve(dataDir, 'mv-view-counter.json');
  const fansubFile = path.resolve(dataDir, 'fansub-videos.json');
  const mediaRegistryFile = path.resolve(dataDir, 'media-registry.json');
  const adminKeyAuthFile = path.resolve(dataDir, 'admin-auth.json');
  const adminStaffFile = path.resolve(dataDir, 'admin-staff.json');

  interface StoredAdminStaffAccount {
    id: string;
    username: string;
    displayName: string;
    email: string;
    role: 'Editor' | 'Admin' | 'Super Admin';
    passwordHash: string;
    salt: string;
    isActive: boolean;
    createdAt: number;
    updatedAt: number;
    lastLoginAt?: number;
  }

  const readAdminStaffAccounts = async (options?: {
    bypassCache?: boolean;
  }): Promise<StoredAdminStaffAccount[]> => {
    const raw = await readCloudBackedJson<{ accounts?: StoredAdminStaffAccount[] }>(
      adminStaffFile,
      { accounts: [] },
      options
    ).catch(() => ({ accounts: [] }));
    return Array.isArray(raw?.accounts) ? raw.accounts : [];
  };

  const sanitizeStaffRow = (acc: StoredAdminStaffAccount) => ({
    id: acc.id,
    username: acc.username,
    displayName: acc.displayName,
    email: acc.email,
    role: acc.role,
    isActive: acc.isActive !== false,
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
    lastLoginAt: acc.lastLoginAt ?? null,
  });

  interface StoredAdminAuditEntry {
    id: string;
    createdAt: number;
    actorId: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    target?: string;
    summary: string;
  }

  interface StoredClientErrorEntry {
    id: string;
    createdAt: number;
    message: string;
    stack?: string;
    path: string;
    source: string;
  }

  const readAdminAuditLogs = async (options?: {
    bypassCache?: boolean;
  }): Promise<StoredAdminAuditEntry[]> => {
    const raw = await readCloudBackedJson<{ entries?: StoredAdminAuditEntry[] }>(
      adminAuditLogFile,
      { entries: [] },
      options
    ).catch(() => ({ entries: [] }));
    return Array.isArray(raw?.entries) ? raw.entries : [];
  };

  const appendAdminAuditLog = async (entry: Omit<StoredAdminAuditEntry, 'id' | 'createdAt'>) => {
    try {
      await withFileLock(adminAuditLogFile, async () => {
        const existing = await readAdminAuditLogs({ bypassCache: true });
        const nextEntry: StoredAdminAuditEntry = {
          id: `audit-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          createdAt: Date.now(),
          actorId: sanitizeFanText(entry.actorId, 80),
          actorEmail: sanitizeFanText(entry.actorEmail, 120),
          actorRole: sanitizeFanText(entry.actorRole, 40),
          action: sanitizeFanText(entry.action, 60),
          target: entry.target ? sanitizeFanText(entry.target, 120) : undefined,
          summary: sanitizeFanText(entry.summary, 300),
        };
        const updated = [nextEntry, ...existing].slice(0, 300);
        await writeJsonAtomic(adminAuditLogFile, { entries: updated }, { backgroundCloudSync: true });
      });
    } catch {
      // Non-blocking audit persistence
    }
  };

  const readClientErrors = async (options?: {
    bypassCache?: boolean;
  }): Promise<StoredClientErrorEntry[]> => {
    const raw = await readCloudBackedJson<{ errors?: StoredClientErrorEntry[] }>(
      clientErrorsFile,
      { errors: [] },
      options
    ).catch(() => ({ errors: [] }));
    return Array.isArray(raw?.errors) ? raw.errors : [];
  };

  const appendClientError = async (entry: Omit<StoredClientErrorEntry, 'id' | 'createdAt'>) => {
    await withFileLock(clientErrorsFile, async () => {
      const existing = await readClientErrors({ bypassCache: true });
      const nextErr: StoredClientErrorEntry = {
        id: `cerr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        createdAt: Date.now(),
        message: entry.message,
        stack: entry.stack,
        path: entry.path,
        source: entry.source,
      };
      const updated = [nextErr, ...existing].slice(0, 250);
      await writeJsonAtomic(clientErrorsFile, { errors: updated }, { backgroundCloudSync: true });
    });
  };

  interface StoredGalleryComment {
    id: string;
    galleryItemId: string;
    authorId: string;
    authorName: string;
    authorAvatar?: string;
    isVerifiedMember: boolean;
    text: string;
    createdAt: number;
  }

  const FORBIDDEN_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const isSafeRecordKey = (val: string): boolean =>
    Boolean(val) && val.length <= 100 && !FORBIDDEN_MAP_KEYS.has(val) && !val.includes('..');

  const readGalleryCommentsMap = async (options?: {
    bypassCache?: boolean;
  }): Promise<Record<string, StoredGalleryComment[]>> => {
    const raw = await readCloudBackedJson<Record<string, unknown>>(
      galleryCommentsFile,
      {},
      options
    );
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, StoredGalleryComment[]> = {};
    for (const [k, list] of Object.entries(raw)) {
      if (!isSafeRecordKey(k) || !Array.isArray(list)) continue;
      out[k] = list.filter(
        (entry): entry is StoredGalleryComment =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          typeof (entry as StoredGalleryComment).id === 'string' &&
          typeof (entry as StoredGalleryComment).text === 'string'
      );
    }
    return out;
  };

  const enrichGalleryItemsWithMetrics = (
    items: Array<Record<string, unknown>>,
    cmsState: Record<string, unknown>,
    commentsMap: Record<string, StoredGalleryComment[]>
  ): Array<Record<string, unknown>> => {
    const engBucket =
      cmsState.engagementMetrics &&
      typeof cmsState.engagementMetrics === 'object' &&
      !Array.isArray(cmsState.engagementMetrics)
        ? (cmsState.engagementMetrics as Record<string, unknown>)
        : {};
    const galleryEng =
      engBucket.gallery && typeof engBucket.gallery === 'object' && !Array.isArray(engBucket.gallery)
        ? (engBucket.gallery as Record<string, Record<string, unknown>>)
        : {};

    return items.map((item) => {
      const id = typeof item.id === 'string' ? item.id : '';
      if (!id || !isSafeRecordKey(id)) return item;
      const metrics = Object.hasOwn(galleryEng, id) ? galleryEng[id] : undefined;
      const commentsList = Object.hasOwn(commentsMap, id) ? commentsMap[id] : undefined;
      const likesCount =
        typeof metrics?.likesCount === 'number'
          ? metrics.likesCount
          : typeof item.likesCount === 'number'
            ? item.likesCount
            : 0;
      const sharesCount =
        typeof metrics?.sharesCount === 'number'
          ? metrics.sharesCount
          : typeof item.sharesCount === 'number'
            ? item.sharesCount
            : 0;
      const commentsCount = Array.isArray(commentsList)
        ? commentsList.length
        : typeof metrics?.commentsCount === 'number'
          ? metrics.commentsCount
          : typeof item.commentsCount === 'number'
            ? item.commentsCount
            : 0;
      return {
        ...item,
        likesCount,
        sharesCount,
        commentsCount,
      };
    });
  };
  const repoCmsStateFile = path.resolve(__dirname, 'data', 'cms-state.json');
  await Promise.all([
    fs.mkdir(uploadsDir, { recursive: true }),
    fs.mkdir(fanUploadsDir, { recursive: true }),
    fs.mkdir(fanAvatarsDir, { recursive: true }),
    fs.mkdir(dataDir, { recursive: true }),
    fs.mkdir(dataUploadsDir, { recursive: true }),
    fs.mkdir(dataFanUploadsDir, { recursive: true }),
    fs.mkdir(dataFanAvatarsDir, { recursive: true }),
  ]);
  if (cmsStateFile !== repoCmsStateFile) {
    try {
      const [liveState, repoState] = await Promise.all([
        readLocalJsonFallback<Record<string, unknown>>(cmsStateFile, {}),
        readLocalJsonFallback<Record<string, unknown>>(repoCmsStateFile, {}),
      ]);
      const hasLive = Object.keys(liveState).length > 0;
      const hasRepo = Object.keys(repoState).length > 0;
      if (hasLive || hasRepo) {
        const liveMeta =
          liveState._meta && typeof liveState._meta === 'object' && !Array.isArray(liveState._meta)
            ? (liveState._meta as Record<string, number>)
            : {};
        const repoMeta =
          repoState._meta && typeof repoState._meta === 'object' && !Array.isArray(repoState._meta)
            ? (repoState._meta as Record<string, number>)
            : {};
        const liveTs = Number(liveState._updatedAt || 0);
        const repoTs = Number(repoState._updatedAt || 0);
        const merged: Record<string, unknown> = { ...(hasLive ? liveState : repoState) };
        const mergedMeta: Record<string, number> = { ...(hasLive ? liveMeta : repoMeta) };
        let liveChanged = false;
        let repoChanged = false;
        const allKeys = new Set([...Object.keys(liveState), ...Object.keys(repoState)]);
        for (const k of allKeys) {
          if (k === '_meta' || k === '_updatedAt' || k === '_updatedBy') continue;
          const inLive = k in liveState;
          const inRepo = k in repoState;
          const lKeyTs = typeof liveMeta[k] === 'number' ? liveMeta[k] : liveTs;
          const rKeyTs = typeof repoMeta[k] === 'number' ? repoMeta[k] : repoTs;
          if (inRepo && (!inLive || rKeyTs > lKeyTs)) {
            merged[k] = repoState[k];
            if (typeof repoMeta[k] === 'number') mergedMeta[k] = repoMeta[k];
            liveChanged = true;
          } else if (inLive && (!inRepo || lKeyTs > rKeyTs)) {
            merged[k] = liveState[k];
            if (typeof liveMeta[k] === 'number') mergedMeta[k] = liveMeta[k];
            repoChanged = true;
          }
        }
        merged._meta = mergedMeta;
        merged._updatedAt = Math.max(liveTs, repoTs);
        merged._updatedBy = repoTs > liveTs ? repoState._updatedBy : liveState._updatedBy;
        if (liveChanged) {
          await writeLocalJsonOnly(cmsStateFile, merged);
          cloudJsonCache.delete('cms-state.json');
        }
        if (repoChanged) {
          await writeLocalJsonOnly(repoCmsStateFile, merged);
        }
      }
    } catch {
      // Ignore non-fatal initial CMS reconciliation
    }
  }
  let lastUpstreamPullAt = 0;
  let upstreamPullInFlight: Promise<{ ok: boolean; updatedKeys: string[] }> | null = null;
  let triggerGiveawayUpstreamPull: ((opts?: { force?: boolean }) => Promise<{ ok: boolean; changed: boolean }>) | null = null;

  const pullLatestCmsFromUpstreams = async (options?: {
    force?: boolean;
  }): Promise<{ ok: boolean; updatedKeys: string[] }> => {
    const now = Date.now();
    if (!options?.force && now - lastUpstreamPullAt < 15_000) {
      return { ok: true, updatedKeys: [] };
    }
    if (upstreamPullInFlight) return upstreamPullInFlight;

    upstreamPullInFlight = (async () => {
      try {
        lastUpstreamPullAt = Date.now();
        const pbBase = getPocketBaseConfigSummary().baseUrl;
        const remoteBase = (
          process.env.REMOTE_CMS_SYNC_URL || 'https://prizefordice.com'
        )
          .trim()
          .replace(/\/+$/, '');
        const selfAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');

        let peerOrigin = '';
        if (remoteBase) {
          try {
            const parsedRemote = new URL(remoteBase);
            const parsedSelf = selfAppUrl ? new URL(selfAppUrl) : null;
            const isSelf =
              parsedRemote.hostname === 'localhost' ||
              parsedRemote.hostname === '127.0.0.1' ||
              (parsedSelf && parsedRemote.origin === parsedSelf.origin);
            if (!isSelf && (parsedRemote.protocol === 'https:' || parsedRemote.protocol === 'http:')) {
              peerOrigin = parsedRemote.origin;
            }
          } catch {
            peerOrigin = '';
          }
        }

        const [pbSnap, peerSnap] = await Promise.all([
          fetchPocketBaseCmsSnapshotServer(pbBase).catch(() => null),
          peerOrigin
            ? (() => {
                const syncSecret = (process.env.CMS_SYNC_SECRET || '').trim();
                const peerHeaders: Record<string, string> = { Accept: 'application/json' };
                if (syncSecret) {
                  peerHeaders['x-pfd-sync-secret'] = syncSecret;
                }
                const peerUrl = syncSecret
                  ? `${peerOrigin}/backend/cms?fresh=1`
                  : `${peerOrigin}/backend/cms`;
                return fetch(peerUrl, {
                  headers: peerHeaders,
                  signal: AbortSignal.timeout(8000),
                });
              })()
                .then(async (r) => {
                  if (!r.ok) return null;
                  const ct = (r.headers.get('content-type') || '').toLowerCase();
                  if (!ct.includes('application/json')) return null;
                  const json = (await r.json()) as Record<string, unknown>;
                  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
                  const meta =
                    json._meta && typeof json._meta === 'object' && !Array.isArray(json._meta)
                      ? (json._meta as Record<string, number>)
                      : {};
                  return { data: json, meta };
                })
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!pbSnap && !peerSnap) {
          return { ok: false, updatedKeys: [] };
        }

        const updatedKeys = await withFileLock(cmsStateFile, async () => {
          const current = await readCmsStateFile(cmsStateFile, { bypassCache: true });
          const currentMeta =
            current._meta && typeof current._meta === 'object' && !Array.isArray(current._meta)
              ? { ...(current._meta as Record<string, number>) }
              : {};
          const nextState: Record<string, unknown> = { ...current };
          const changedKeys: string[] = [];

          const applyCandidate = (source: { data: Record<string, unknown>; meta: Record<string, number> } | null) => {
            if (!source) return;
            for (const key of ALLOWED_CMS_KEYS) {
              if (!(key in source.data)) continue;
              const incomingVal = source.data[key];
              if (incomingVal === undefined || incomingVal === null) continue;
              const incomingTs =
                typeof source.meta[key] === 'number' && Number.isFinite(source.meta[key])
                  ? source.meta[key]
                  : 0;
              const curTs =
                typeof currentMeta[key] === 'number' && Number.isFinite(currentMeta[key])
                  ? currentMeta[key]
                  : 0;
              const hasLocal = key in nextState && nextState[key] !== undefined && nextState[key] !== null;
              if (!hasLocal || (incomingTs > 0 && incomingTs > curTs)) {
                nextState[key] = incomingVal;
                if (incomingTs > 0) currentMeta[key] = incomingTs;
                if (!changedKeys.includes(key)) changedKeys.push(key);
              }
            }
          };

          // Apply PocketBase first, then peer backend; strictly per-key newest timestamp wins
          applyCandidate(pbSnap);
          applyCandidate(peerSnap);

          if (changedKeys.length > 0) {
            nextState._meta = currentMeta;
            const maxMetaTs = Object.values(currentMeta).reduce(
              (acc, v) => (typeof v === 'number' && Number.isFinite(v) && v > acc ? v : acc),
              0
            );
            nextState._updatedAt = Math.max(Number(current._updatedAt || 0), maxMetaTs, Date.now());
            await writeJsonAtomic(cmsStateFile, nextState, { skipRelay: true });
            if (cmsStateFile !== repoCmsStateFile) {
              await writeLocalJsonOnly(repoCmsStateFile, nextState).catch(() => {});
            }
            console.log(`[cms-upstream-sync] Restored/updated ${changedKeys.length} keys: ${changedKeys.join(', ')}`);
          }
          return changedKeys;
        });

        return { ok: true, updatedKeys };
      } catch (err) {
        console.warn(
          `[cms-upstream-sync] Failed: ${err instanceof Error ? err.message : String(err)}`
        );
        return { ok: false, updatedKeys: [] };
      } finally {
        upstreamPullInFlight = null;
      }
    })();

    return upstreamPullInFlight;
  };

  setTimeout(() => {
    void pullLatestCmsFromUpstreams({ force: true }).catch(() => {});
    void syncUploadSubdirBidirectional(uploadsDir, dataUploadsDir).catch(() => {});
    if (triggerGiveawayUpstreamPull) {
      void triggerGiveawayUpstreamPull({ force: true }).catch(() => {});
    }
  }, 1_500).unref();

  setInterval(() => {
    void pullLatestCmsFromUpstreams().catch(() => {});
    if (triggerGiveawayUpstreamPull) {
      void triggerGiveawayUpstreamPull().catch(() => {});
    }
  }, 180_000).unref();

  const requireMemberSession = createRequireMemberSession(fanMembersFile);
  const requireAdminRole = createRequireAdminRole(fanMembersFile);

  // Persist uploaded media directly into the repository (/public/uploads) + /data/uploads backup
  const persistUploadedMedia = async (
    relSubPath: string,
    buffer: Buffer,
    mimeType: string,
    options?: {
      category?: 'admin' | 'fan-gallery' | 'fan-avatar' | 'fansub' | 'migrated';
      uploadedBy?: string | null;
    }
  ): Promise<{
    url: string;
    objectKey: string;
    publicUrl: string;
    storage: 'repo';
  }> => {
    const cleanRel = relSubPath.replace(/\\/g, '/').replace(/^\/+/, '');
    const safeKey = normalizeSafeMediaObjectKey(cleanRel);
    if (!safeKey) {
      throw new Error('Invalid media path');
    }

    const publicTarget = path.resolve(uploadsDir, safeKey);
    const dataTarget = path.resolve(dataUploadsDir, safeKey);
    if (!publicTarget.startsWith(uploadsDir + path.sep) || !dataTarget.startsWith(dataUploadsDir + path.sep)) {
      throw new Error('Invalid media path');
    }
    await fs.mkdir(path.dirname(publicTarget), { recursive: true });
    await fs.mkdir(path.dirname(dataTarget), { recursive: true });
    await fs.writeFile(publicTarget, buffer);
    await fs.writeFile(dataTarget, buffer);

    const localUrl = `/uploads/${safeKey}`;
    await recordMediaAssetMetadata({
      registryFile: mediaRegistryFile,
      objectKey: safeKey,
      publicUrl: localUrl,
      mimeType,
      sizeBytes: buffer.length,
      category: options?.category || 'admin',
      uploadedBy: options?.uploadedBy || null,
      source: 'repo',
    });
    if (options?.category === 'admin' || options?.category === 'fansub') {
      void relayUploadedMediaToPeer(safeKey, buffer, mimeType);
    }
    return {
      url: localUrl,
      objectKey: safeKey,
      publicUrl: localUrl,
      storage: 'repo',
    };
  };

  const deleteManagedMediaUrls = async (urls: Iterable<string>): Promise<void> => {
    for (const rawUrl of urls) {
      const objectKey = extractLocalUploadKeyFromUrl(rawUrl);
      if (!objectKey) continue;
      const unlinkTasks: Promise<unknown>[] = [];
      for (const baseDir of [uploadsDir, dataUploadsDir]) {
        const candidate = path.resolve(baseDir, objectKey);
        if (candidate.startsWith(baseDir + path.sep)) {
          unlinkTasks.push(fs.unlink(candidate).catch(() => {}));
        }
      }
      unlinkTasks.push(
        removeMediaAssetMetadata({
          registryFile: mediaRegistryFile,
          objectKey,
        }).catch(() => {})
      );
      await Promise.allSettled(unlinkTasks);
    }
  };

  const WITH_DICE_CAMPAIGN_REVEAL_ISO = '2026-12-28T22:00:00+07:00';
  const WITH_DICE_CAMPAIGN_REVEAL_MS = Date.parse(WITH_DICE_CAMPAIGN_REVEAL_ISO);
  const WITH_DICE_CAMPAIGN_START_MS = Date.parse('2026-12-29T00:00:00+07:00');
  const WITH_DICE_CAMPAIGN_END_MS = Date.parse('2027-01-03T23:59:59+07:00');
  const WITH_DICE_POSTER_FILE = '___________________________00dae76e.jpg';
  const WITH_DICE_POSTER_PATH = path.join(aistudioAssetsDir, WITH_DICE_POSTER_FILE);
  let withDiceUnlockedPayloadCache: {
    builtAt: number;
    phase: 'upcoming' | 'open' | 'ended';
    payload: SerializedPayloadCache;
  } | null = null;
  let withDicePosterRamCache: { buf: Buffer; etag: string } | null = null;
  let withDicePosterInFlight: Promise<{ buf: Buffer; etag: string } | null> | null = null;

  app.get('/backend/campaigns/with-dice-with-love', async (req: Request, res: Response) => {
    const serverNow = Date.now();
    if (serverNow < WITH_DICE_CAMPAIGN_REVEAL_MS) {
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({
        unlocked: false,
        revealAt: WITH_DICE_CAMPAIGN_REVEAL_ISO,
        serverNow,
      });
      return;
    }
    const phase: 'upcoming' | 'open' | 'ended' =
      serverNow < WITH_DICE_CAMPAIGN_START_MS
        ? 'upcoming'
        : serverNow <= WITH_DICE_CAMPAIGN_END_MS
          ? 'open'
          : 'ended';
    const statusTh =
      phase === 'open'
        ? 'กำลังเปิดให้ร่วมกิจกรรม'
        : phase === 'ended'
          ? 'จบกิจกรรมแล้ว'
          : 'เร็วๆ นี้';
    const statusEn =
      phase === 'open' ? 'Open Now' : phase === 'ended' ? 'Ended' : 'Opening Soon';
    if (
      !withDiceUnlockedPayloadCache ||
      withDiceUnlockedPayloadCache.phase !== phase ||
      serverNow - withDiceUnlockedPayloadCache.builtAt > 10_000
    ) {
      const built = await buildSerializedPayload({
        unlocked: true,
        revealAt: WITH_DICE_CAMPAIGN_REVEAL_ISO,
        serverNow,
        eyebrow: 'COUNTDOWN 2027 · WITH DICE, WITH LOVE',
        title: '10 Little Wishes',
        hashtag: '#WithDICEWithLove',
        descriptionTh: 'เขียนคำอวยพรปีใหม่ให้ DICE แล้วเลือกกิ่งที่อยากแขวน',
        descriptionEn: 'Write your New Year wish for DICE and choose a branch to hang it on.',
        period: '29 DEC 2026 – 3 JAN 2027',
        statusTh,
        statusEn,
        posterUrl: '/backend/campaigns/with-dice-with-love/poster',
      });
      withDiceUnlockedPayloadCache = { builtAt: serverNow, phase, payload: built };
    }
    safeSetHeader(res, 'Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=120');
    sendCachedBufferResponse(req, res, withDiceUnlockedPayloadCache.payload);
  });

  const GIVEAWAY_ROOT_DIR = path.resolve(process.cwd(), 'public', 'GiveAway');
  const GIVEAWAY_DATA_ROOT_DIR = path.resolve(dataDir, 'giveaways');
  const GIVEAWAY_TMP_DIR = path.resolve(dataDir, '.giveaway-uploads-tmp');
  const GIVEAWAY_CATALOG_FILE = path.resolve(dataDir, 'giveaways.json');
  const REPO_GIVEAWAY_CATALOG_FILE = path.resolve(process.cwd(), 'data', 'giveaways.json');
  const SAFE_GIVEAWAY_UPLOAD_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

  const streamReadableToFile = async (
    readable: NodeJS.ReadableStream,
    filePath: string,
    options?: { flags?: 'w' | 'a' | 'r+'; start?: number }
  ): Promise<number> => {
    const out = createWriteStream(filePath, {
      flags: options?.flags ?? 'w',
      ...(typeof options?.start === 'number' && options.start >= 0 ? { start: options.start } : {}),
    });
    let bytesWritten = 0;
    readable.on('data', (chunk: Buffer | string) => {
      bytesWritten += typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length;
    });
    await pipeline(readable, out);
    return bytesWritten;
  };

  const atomicCopyFile = async (srcPath: string, destPath: string, mtimeMs?: number): Promise<void> => {
    const tmpDest = `${destPath}.tmp-${crypto.randomBytes(6).toString('hex')}`;
    try {
      await fs.copyFile(srcPath, tmpDest);
      if (typeof mtimeMs === 'number' && mtimeMs > 0) {
        const mtime = new Date(mtimeMs);
        await fs.utimes(tmpDest, mtime, mtime).catch(() => {});
      }
      await fs.rename(tmpDest, destPath);
    } catch (err) {
      await fs.unlink(tmpDest).catch(() => {});
      throw err;
    }
  };

  const installTempFileToGiveawayDirs = async (
    srcTmpPath: string,
    pubDir: string,
    mirrorDir: string,
    baseName: string,
    mtimeMs?: number
  ): Promise<{ sizeBytes: number; pubFile: string; mirrorFile: string }> => {
    const pubFile = path.resolve(pubDir, baseName);
    const mirrorFile = path.resolve(mirrorDir, baseName);
    if (!pubFile.startsWith(pubDir + path.sep) || !mirrorFile.startsWith(mirrorDir + path.sep)) {
      throw new Error('FORBIDDEN_PATH');
    }
    await Promise.all([
      fs.mkdir(pubDir, { recursive: true }),
      fs.mkdir(mirrorDir, { recursive: true }),
    ]);
    await atomicCopyFile(srcTmpPath, pubFile, mtimeMs);
    await atomicCopyFile(srcTmpPath, mirrorFile, mtimeMs);
    const stat = await fs.stat(pubFile);
    return { sizeBytes: stat.size, pubFile, mirrorFile };
  };

  const GIVEAWAY_RELAY_CHUNK_BYTES = 8 * 1024 * 1024;

  const sendStreamingHttpRequest = (
    targetUrl: string,
    options: {
      method?: string;
      headers?: Record<string, string>;
      filePath?: string;
      start?: number;
      end?: number;
      contentLength?: number;
      timeoutMs?: number;
    }
  ): Promise<{ status: number; body: string }> =>
    new Promise((resolve, reject) => {
      let settled = false;
      const parsed = new URL(targetUrl);
      const client = parsed.protocol === 'https:' ? https : http;
      const headers: Record<string, string> = { ...(options.headers || {}) };
      if (typeof options.contentLength === 'number' && options.contentLength >= 0) {
        headers['Content-Length'] = String(options.contentLength);
      }

      let readStream: ReturnType<typeof createReadStream> | null = null;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        fn();
      };

      const req = client.request(
        parsed,
        {
          method: options.method || 'POST',
          headers,
          timeout: options.timeoutMs ?? 60_000,
        },
        (res) => {
          const chunks: Buffer[] = [];
          let totalLen = 0;
          res.on('data', (chunk: Buffer) => {
            if (totalLen < 65_536) {
              chunks.push(chunk);
              totalLen += chunk.length;
            }
          });
          res.on('end', () => {
            finish(() =>
              resolve({
                status: res.statusCode ?? 0,
                body: Buffer.concat(chunks).toString('utf8'),
              })
            );
          });
          res.on('error', (err) => finish(() => reject(err)));
        }
      );

      req.on('timeout', () => {
        readStream?.destroy();
        const err = new Error(`request timeout after ${options.timeoutMs ?? 60_000}ms`);
        req.destroy(err);
        finish(() => reject(err));
      });

      req.on('error', (err) => {
        readStream?.destroy();
        finish(() => reject(err));
      });

      if (options.filePath) {
        readStream = createReadStream(options.filePath, {
          ...(typeof options.start === 'number' ? { start: options.start } : {}),
          ...(typeof options.end === 'number' ? { end: options.end } : {}),
          highWaterMark: 256 * 1024,
        });
        readStream.on('error', (err) => {
          req.destroy(err);
          finish(() => reject(err));
        });
        readStream.pipe(req);
      } else {
        req.end();
      }
    });

  const peerAlreadyHasMatchingGiveawayFile = async (
    peerOrigin: string,
    secret: string,
    slug: string,
    filename: string,
    sizeBytes: number,
    mtimeMs: number
  ): Promise<boolean> => {
    try {
      const manifestRes = await fetch(`${peerOrigin}/backend/giveaway/sync-manifest`, {
        headers: { 'X-PFD-Sync-Secret': secret, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null);
      if (manifestRes?.ok) {
        const manifest = (await manifestRes.json()) as {
          fileManifest?: Array<{ slug?: string; name?: string; sizeBytes?: number; modifiedAtMs?: number }>;
        };
        const hit = manifest.fileManifest?.find(
          (f) =>
            f &&
            typeof f.slug === 'string' &&
            f.slug.toLowerCase() === slug.toLowerCase() &&
            f.name === filename
        );
        if (hit && Number(hit.sizeBytes) === sizeBytes) {
          if (!hit.modifiedAtMs || Math.abs(hit.modifiedAtMs - mtimeMs) <= 2000) return true;
        }
        return false;
      }
      if (manifestRes?.status === 404) {
        const detailRes = await fetch(
          `${peerOrigin}/backend/giveaway/${encodeURIComponent(slug)}`,
          {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(8000),
          }
        ).catch(() => null);
        if (detailRes?.ok) {
          const detail = (await detailRes.json()) as {
            files?: Array<{ name?: string; sizeBytes?: number; modifiedAtMs?: number }>;
          };
          const hit = detail.files?.find((f) => f && f.name === filename);
          if (hit && Number(hit.sizeBytes) === sizeBytes) return true;
        }
      }
    } catch {
      // Ignore probe error and proceed with relay
    }
    return false;
  };

  type GiveawayCatalogEntry = GiveawayFolderRecord;

  const ALLOWED_GIVEAWAY_EXTS = new Set([
    '.pdf',
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.gif',
    '.avif',
    '.ics',
    '.ical',
    '.txt',
    '.md',
    '.csv',
    '.zip',
    '.rar',
    '.7z',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx',
    '.ppt',
    '.pptx',
    '.psd',
    '.ai',
    '.ttf',
    '.otf',
    '.woff2',
  ]);
  const ALLOWED_GIVEAWAY_ACCENTS = new Set<GiveawayAccent>(['blue', 'forest', 'crimson', 'slate', 'gold']);

  const classifyGiveawayCategory = (
    ext: string
  ): 'image' | 'calendar' | 'document' | 'archive' | 'other' => {
    const clean = ext.toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(clean)) return 'image';
    if (['.ics', '.ical'].includes(clean)) return 'calendar';
    if (['.pdf', '.txt', '.md', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.ppt', '.pptx'].includes(clean))
      return 'document';
    if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(clean)) return 'archive';
    return 'other';
  };

  const readGiveawayCatalogFileOnly = async (filePath: string): Promise<GiveawayCatalogState | null> => {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      return parseGiveawayCatalogState(JSON.parse(raw) as unknown);
    } catch {
      return null;
    }
  };

  /**
   * Reads GiveAway catalog state without auto-seeding placeholder folders or files.
   * Reconciles `dataDir/giveaways.json` and repo `data/giveaways.json` when distinct.
   */
  const readGiveawayCatalogState = async (): Promise<GiveawayCatalogState> => {
    const live = await readGiveawayCatalogFileOnly(GIVEAWAY_CATALOG_FILE);
    if (GIVEAWAY_CATALOG_FILE !== REPO_GIVEAWAY_CATALOG_FILE) {
      const repo = await readGiveawayCatalogFileOnly(REPO_GIVEAWAY_CATALOG_FILE);
      if (live && repo) {
        return mergeGiveawayCatalogStates(live, repo).state;
      }
      if (repo) return repo;
    }
    return live ?? createEmptyGiveawayCatalogState();
  };

  const readGiveawayCatalog = async (): Promise<GiveawayCatalogEntry[]> => {
    const state = await readGiveawayCatalogState();
    return state.folders;
  };

  const GIVEAWAY_INSTANCE_ID = crypto.randomBytes(8).toString('hex');
  let selfLoopDetectedOrigin = '';

  const resolveGiveawayPeerOrigin = (): string => {
    const explicitRemote = (process.env.REMOTE_CMS_SYNC_URL || '').trim().replace(/\/+$/, '');
    const selfAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    const publicSiteUrl = (process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
    const isDevRuntime =
      process.env.NODE_ENV !== 'production' ||
      /ais-dev|ais-pre|localhost|127\.0\.0\.1/i.test(selfAppUrl);
    const remoteBase = explicitRemote || (isDevRuntime ? 'https://prizefordice.com' : '');
    if (!remoteBase) return '';
    try {
      const parsedRemote = new URL(remoteBase);
      if (selfLoopDetectedOrigin && parsedRemote.origin === selfLoopDetectedOrigin) return '';
      const selfOrigins = new Set<string>();
      for (const candidate of [selfAppUrl, publicSiteUrl]) {
        if (!candidate) continue;
        try {
          selfOrigins.add(new URL(candidate).origin);
        } catch {
          // ignore malformed env URL
        }
      }
      const isSelf =
        parsedRemote.hostname === 'localhost' ||
        parsedRemote.hostname === '127.0.0.1' ||
        selfOrigins.has(parsedRemote.origin);
      if (!isSelf && (parsedRemote.protocol === 'https:' || parsedRemote.protocol === 'http:')) {
        return parsedRemote.origin;
      }
    } catch {
      return '';
    }
    return '';
  };

  const isGiveawayPeerSyncConfigured = (): boolean =>
    Boolean(resolveGiveawayPeerOrigin() && (process.env.CMS_SYNC_SECRET || '').trim());

  const writeGiveawayStateFile = async (filePath: string, state: GiveawayCatalogState): Promise<void> => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tmpPath, filePath);
  };

  const isValidRelaySyncSecret = (req: Request): boolean => {
    const configuredSecret = (process.env.CMS_SYNC_SECRET || '').trim();
    if (!configuredSecret) return false;
    const provided = String(req.headers['x-pfd-sync-secret'] || '').trim();
    const expectedBuf = Buffer.from(configuredSecret, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');
    return (
      expectedBuf.length > 0 &&
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf)
    );
  };

  const relayGiveawayCatalogToPeer = async (state: GiveawayCatalogState): Promise<void> => {
    const peerOrigin = resolveGiveawayPeerOrigin();
    const secret = (process.env.CMS_SYNC_SECRET || '').trim();
    if (!peerOrigin || !secret) return;
    try {
      const res = await fetch(`${peerOrigin}/backend/giveaway/relay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-PFD-Sync-Secret': secret,
          'X-PFD-Relay-Hop': '1',
        },
        body: JSON.stringify(state),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        console.warn(`[giveaway-relay] Peer push returned HTTP ${res.status} from ${peerOrigin}`);
      }
    } catch (err) {
      console.warn(`[giveaway-relay] Peer push failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const giveawayRelayInFlight = new Set<string>();
  let giveawayRelayQueueRunning = false;
  const giveawayRelayQueue: Array<{
    op: 'upload';
    slug: string;
    filename: string;
    filePath: string;
    ts: number;
    sizeBytes: number;
  }> = [];

  const enqueueGiveawayFilePush = (item: {
    slug: string;
    filename: string;
    filePath: string;
    ts: number;
    sizeBytes: number;
  }) => {
    const key = makeGiveawayFileTombstoneKey(item.slug, item.filename);
    if (giveawayRelayInFlight.has(key) || giveawayRelayQueue.some((q) => makeGiveawayFileTombstoneKey(q.slug, q.filename) === key)) {
      return;
    }
    giveawayRelayQueue.push({ op: 'upload', ...item });
    giveawayRelayQueue.sort((a, b) => a.sizeBytes - b.sizeBytes);
    if (giveawayRelayQueueRunning) return;
    giveawayRelayQueueRunning = true;
    void (async () => {
      try {
        while (giveawayRelayQueue.length > 0) {
          const next = giveawayRelayQueue.shift();
          if (!next) break;
          await relayGiveawayFileOpToPeer({
            op: 'upload',
            slug: next.slug,
            filename: next.filename,
            filePath: next.filePath,
            ts: next.ts,
          });
        }
      } finally {
        giveawayRelayQueueRunning = false;
      }
    })();
  };

  const relayGiveawayFileOpToPeer = async (params: {
    op: 'upload' | 'delete' | 'delete_folder';
    slug: string;
    filename?: string;
    filePath?: string;
    ts?: number;
  }): Promise<void> => {
    const peerOrigin = resolveGiveawayPeerOrigin();
    const secret = (process.env.CMS_SYNC_SECRET || '').trim();
    if (!peerOrigin || !secret) return;

    const opTs = params.ts ?? Date.now();
    const baseHeaders: Record<string, string> = {
      'Content-Type': 'application/octet-stream',
      'X-PFD-Sync-Secret': secret,
      'X-PFD-Relay-Hop': '1',
      'X-PFD-Giveaway-Op': params.op,
      'X-PFD-Giveaway-Slug': encodeURIComponent(params.slug),
      'X-PFD-Giveaway-Ts': String(opTs),
      ...(params.filename ? { 'X-PFD-Giveaway-File': encodeURIComponent(params.filename) } : {}),
    };

    const flightKey =
      params.op === 'upload' && params.filename
        ? makeGiveawayFileTombstoneKey(params.slug, params.filename)
        : '';
    if (flightKey && giveawayRelayInFlight.has(flightKey)) return;
    if (flightKey) giveawayRelayInFlight.add(flightKey);

    try {
      if (params.op !== 'upload') {
        const res = await sendStreamingHttpRequest(`${peerOrigin}/backend/giveaway/relay-file`, {
          method: 'POST',
          headers: baseHeaders,
          contentLength: 0,
          timeoutMs: 15_000,
        });
        if (res.status < 200 || res.status >= 300) {
          console.warn(`[giveaway-relay-file] Peer push returned HTTP ${res.status} for ${params.slug}`);
        }
        return;
      }

      if (!params.filePath || !params.filename) return;
      const stat = await fs.stat(params.filePath).catch(() => null);
      if (!stat?.isFile() || stat.size === 0) return;

      // Avoid re-uploading when peer already stores the exact same file (e.g., shared storage / already synced)
      const alreadySynced = await peerAlreadyHasMatchingGiveawayFile(
        peerOrigin,
        secret,
        params.slug,
        params.filename,
        stat.size,
        opTs
      );
      if (alreadySynced) return;

      // Small files (<= 8 MB): direct single native HTTP/HTTPS stream
      if (stat.size <= GIVEAWAY_RELAY_CHUNK_BYTES) {
        const res = await sendStreamingHttpRequest(`${peerOrigin}/backend/giveaway/relay-file`, {
          method: 'POST',
          headers: baseHeaders,
          filePath: params.filePath,
          start: 0,
          end: stat.size - 1,
          contentLength: stat.size,
          timeoutMs: 120_000,
        });
        if (res.status < 200 || res.status >= 300) {
          console.warn(`[giveaway-relay-file] Peer push returned HTTP ${res.status} for ${params.slug}`);
        }
        return;
      }

      // Larger files (> 8 MB): chunked relay (bypasses proxy 100 MB caps) with 1 retry per chunk
      const uploadId = crypto.randomBytes(12).toString('hex');
      const totalChunks = Math.ceil(stat.size / GIVEAWAY_RELAY_CHUNK_BYTES);
      let chunkEndpointUnsupported = false;

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
        const start = chunkIndex * GIVEAWAY_RELAY_CHUNK_BYTES;
        const end = Math.min(stat.size, start + GIVEAWAY_RELAY_CHUNK_BYTES) - 1;
        const chunkLen = end - start + 1;
        let lastErr: unknown = null;
        let res: { status: number; body: string } | null = null;

        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            res = await sendStreamingHttpRequest(`${peerOrigin}/backend/giveaway/relay-file-chunk`, {
              method: 'POST',
              headers: {
                ...baseHeaders,
                'X-Upload-Id': uploadId,
                'X-Chunk-Index': String(chunkIndex),
                'X-Chunk-Total': String(totalChunks),
                'X-Chunk-Offset': String(start),
                'X-File-Size': String(stat.size),
              },
              filePath: params.filePath,
              start,
              end,
              contentLength: chunkLen,
              timeoutMs: 180_000,
            });
            lastErr = null;
            if (res.status === 404 && chunkIndex === 0) break;
            if (res.status >= 200 && res.status < 300) break;
            if (res.status < 500 && res.status !== 408 && res.status !== 429) break;
          } catch (attemptErr) {
            lastErr = attemptErr;
            res = null;
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 1500));
          }
        }

        if (lastErr) throw lastErr;
        if (!res) return;
        if (res.status === 404 && chunkIndex === 0) {
          chunkEndpointUnsupported = true;
          break;
        }
        if (res.status < 200 || res.status >= 300) {
          console.warn(
            `[giveaway-relay-file] Chunk ${chunkIndex + 1}/${totalChunks} returned HTTP ${res.status} for ${params.slug}/${params.filename}`
          );
          return;
        }
      }

      if (!chunkEndpointUnsupported) {
        console.log(
          `[giveaway-relay-file] Synced ${params.slug}/${params.filename} (${Math.round(stat.size / (1024 * 1024))} MB) to ${peerOrigin}`
        );
        return;
      }

      // Graceful fallback for older peer without /relay-file-chunk: native streaming <= 100 MB
      if (stat.size <= 100 * 1024 * 1024) {
        const res = await sendStreamingHttpRequest(`${peerOrigin}/backend/giveaway/relay-file`, {
          method: 'POST',
          headers: baseHeaders,
          filePath: params.filePath,
          start: 0,
          end: stat.size - 1,
          contentLength: stat.size,
          timeoutMs: 10 * 60 * 1000,
        });
        if (res.status < 200 || res.status >= 300) {
          console.warn(`[giveaway-relay-file] Peer push returned HTTP ${res.status} for ${params.slug}`);
        }
      } else {
        console.warn(
          `[giveaway-relay-file] Peer ${peerOrigin} does not support chunked relay yet; skipped pushing ${Math.round(stat.size / (1024 * 1024))} MB file ${params.filename}`
        );
      }
    } catch (err) {
      const errObj = err as Error & { code?: string; cause?: { code?: string; message?: string } };
      const detail =
        errObj?.cause?.code || errObj?.cause?.message || errObj?.code || errObj?.message || String(err);
      console.warn(`[giveaway-relay-file] Peer push failed for ${params.slug}/${params.filename || ''}: ${detail}`);
    } finally {
      if (flightKey) giveawayRelayInFlight.delete(flightKey);
    }
  };

  const GIVEAWAY_CACHE_TTL_MS = 5_000;
  let giveawayListCache: SerializedPayloadCache | null = null;
  const giveawayFolderCache = new Map<string, SerializedPayloadCache>();
  const giveawaySingleFlight = new SingleFlightGroup<SerializedPayloadCache>();
  const invalidateGiveawayCaches = () => {
    giveawayListCache = null;
    giveawayFolderCache.clear();
  };

  const writeGiveawayCatalogState = async (
    state: GiveawayCatalogState,
    options?: { skipRelay?: boolean; action?: string; slug?: string }
  ): Promise<void> => {
    await writeGiveawayStateFile(GIVEAWAY_CATALOG_FILE, state);
    if (GIVEAWAY_CATALOG_FILE !== REPO_GIVEAWAY_CATALOG_FILE) {
      await writeGiveawayStateFile(REPO_GIVEAWAY_CATALOG_FILE, state).catch(() => {});
    }
    invalidateGiveawayCaches();
    broadcastCmsEvent('giveaway_updated', {
      action: options?.action || 'updated',
      slug: options?.slug || null,
      updatedAt: state.updatedAt || Date.now(),
    });
    if (!options?.skipRelay) {
      void relayGiveawayCatalogToPeer(state);
    }
  };

  const findExistingDirCaseInsensitive = async (rootDir: string, slugKey: string): Promise<string[]> => {
    const entries = await fs.readdir(rootDir, { withFileTypes: true }).catch(() => []);
    const matches: string[] = [];
    for (const ent of entries) {
      if (ent.isDirectory() && ent.name.toLowerCase() === slugKey) {
        const resolved = path.resolve(rootDir, ent.name);
        if (resolved.startsWith(rootDir + path.sep)) matches.push(resolved);
      }
    }
    return matches;
  };

  const pruneDeletedGiveawaysOnDisk = async (state: GiveawayCatalogState): Promise<void> => {
    for (const slugKey of Object.keys(state.deletedFolders)) {
      if (!SAFE_GIVEAWAY_SLUG_RE.test(slugKey)) continue;
      for (const rootDir of [GIVEAWAY_ROOT_DIR, GIVEAWAY_DATA_ROOT_DIR]) {
        const dirs = await findExistingDirCaseInsensitive(rootDir, slugKey);
        await Promise.all(dirs.map((d) => fs.rm(d, { recursive: true, force: true }).catch(() => {})));
      }
    }

    for (const [fileKey, delMs] of Object.entries(state.deletedFiles)) {
      const slashIdx = fileKey.indexOf('/');
      if (slashIdx <= 0 || slashIdx >= fileKey.length - 1) continue;
      const slugKey = fileKey.slice(0, slashIdx);
      const rawName = fileKey.slice(slashIdx + 1);
      const baseName = path.basename(rawName);
      if (!baseName || baseName.startsWith('.') || baseName !== rawName) continue;
      for (const rootDir of [GIVEAWAY_ROOT_DIR, GIVEAWAY_DATA_ROOT_DIR]) {
        const dirs = await findExistingDirCaseInsensitive(rootDir, slugKey);
        for (const d of dirs) {
          const filePath = path.resolve(d, baseName);
          if (!filePath.startsWith(d + path.sep)) continue;
          const st = await fs.stat(filePath).catch(() => null);
          if (st?.isFile() && st.mtimeMs <= delMs) {
            await fs.unlink(filePath).catch(() => {});
          }
        }
      }
    }
  };

  const isHiddenOrTempGiveawayFile = (name: string): boolean =>
    !name || name.startsWith('.') || name.includes('.tmp-');

  const syncGiveawayDirsBidirectional = async (state: GiveawayCatalogState): Promise<void> => {
    const copyMissingSafe = async (srcDir: string, dstDir: string, slugKey: string) => {
      if (slugKey && state.deletedFolders[slugKey]) return;
      const entries = await fs.readdir(srcDir, { withFileTypes: true }).catch(() => []);
      for (const ent of entries) {
        const srcPath = path.join(srcDir, ent.name);
        const dstPath = path.join(dstDir, ent.name);
        if (ent.isDirectory()) {
          const childSlugKey = slugKey || ent.name.toLowerCase();
          if (state.deletedFolders[childSlugKey]) continue;
          await copyMissingSafe(srcPath, dstPath, childSlugKey);
        } else if (ent.isFile() && !isHiddenOrTempGiveawayFile(ent.name) && slugKey) {
          const fileKey = makeGiveawayFileTombstoneKey(slugKey, ent.name);
          const delMs = state.deletedFiles[fileKey] || 0;
          const srcStat = await fs.stat(srcPath).catch(() => null);
          if (!srcStat?.isFile() || srcStat.size === 0) continue;
          if (delMs > 0 && srcStat.mtimeMs <= delMs) continue;
          const dstStat = await fs.stat(dstPath).catch(() => null);
          if (!dstStat?.isFile() || dstStat.size !== srcStat.size) {
            await fs.mkdir(dstDir, { recursive: true }).catch(() => {});
            await atomicCopyFile(srcPath, dstPath, srcStat.mtimeMs).catch(() => {});
          }
        }
      }
    };
    // Persistent DATA_DIR/giveaways is authoritative so deploys wiping public/GiveAway self-heal locally.
    await copyMissingSafe(GIVEAWAY_DATA_ROOT_DIR, GIVEAWAY_ROOT_DIR, '');
    await copyMissingSafe(GIVEAWAY_ROOT_DIR, GIVEAWAY_DATA_ROOT_DIR, '');
  };

  const resolveGiveawayLocalFilePath = async (
    slug: string,
    filename: string
  ): Promise<{ filePath: string; stat: import('fs').Stats } | null> => {
    const baseName = path.basename(filename);
    if (!SAFE_GIVEAWAY_SLUG_RE.test(slug) || isHiddenOrTempGiveawayFile(baseName) || baseName !== filename) {
      return null;
    }
    const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug);
    const pubDir = path.resolve(GIVEAWAY_ROOT_DIR, slug);
    const mirrorFile = path.resolve(mirrorDir, baseName);
    const pubFile = path.resolve(pubDir, baseName);
    if (!mirrorFile.startsWith(mirrorDir + path.sep) || !pubFile.startsWith(pubDir + path.sep)) {
      return null;
    }
    const [mirrorStat, pubStat] = await Promise.all([
      fs.stat(mirrorFile).catch(() => null),
      fs.stat(pubFile).catch(() => null),
    ]);
    const validMirror = mirrorStat?.isFile() ? mirrorStat : null;
    const validPub = pubStat?.isFile() ? pubStat : null;
    if (validMirror && (!validPub || validMirror.mtimeMs >= validPub.mtimeMs)) {
      return { filePath: mirrorFile, stat: validMirror };
    }
    if (validPub) {
      return { filePath: pubFile, stat: validPub };
    }
    return null;
  };

  const scanGiveawayFolder = async (slug: string) => {
    const dataDirSlug = path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug);
    const pubDirSlug = path.resolve(GIVEAWAY_ROOT_DIR, slug);
    if (
      !dataDirSlug.startsWith(GIVEAWAY_DATA_ROOT_DIR + path.sep) ||
      !pubDirSlug.startsWith(GIVEAWAY_ROOT_DIR + path.sep)
    ) {
      return { files: [], totalFiles: 0, totalSizeBytes: 0, updatedAt: null as string | null };
    }

    const byName = new Map<string, { name: string; stat: import('fs').Stats }>();
    for (const rootDir of [GIVEAWAY_DATA_ROOT_DIR, GIVEAWAY_ROOT_DIR]) {
      const dir = path.resolve(rootDir, slug);
      if (!dir.startsWith(rootDir + path.sep)) continue;
      const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
      for (const entry of entries) {
        if (!entry.isFile() || isHiddenOrTempGiveawayFile(entry.name)) continue;
        const resolved = path.resolve(dir, entry.name);
        if (!resolved.startsWith(dir + path.sep)) continue;
        const stat = await fs.stat(resolved).catch(() => null);
        if (!stat?.isFile()) continue;
        const existing = byName.get(entry.name);
        if (!existing || stat.mtimeMs > existing.stat.mtimeMs) {
          byName.set(entry.name, { name: entry.name, stat });
        }
      }
    }

    const files: Array<{
      name: string;
      ext: string;
      category: 'image' | 'calendar' | 'document' | 'archive' | 'other';
      sizeBytes: number;
      modifiedAt: string;
      modifiedAtMs: number;
      isPreviewableImage: boolean;
      previewUrl: string;
      downloadUrl: string;
    }> = [];
    let totalSizeBytes = 0;
    let latestMs = 0;
    const encSlug = encodeURIComponent(slug);

    for (const { name, stat } of byName.values()) {
      const ext = path.extname(name).toLowerCase();
      const category = classifyGiveawayCategory(ext);
      const isPreviewableImage = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(ext);
      totalSizeBytes += stat.size;
      if (stat.mtimeMs > latestMs) latestMs = stat.mtimeMs;
      const encFile = encodeURIComponent(name);
      files.push({
        name,
        ext: ext.replace(/^\./, ''),
        category,
        sizeBytes: stat.size,
        modifiedAt: stat.mtime.toISOString(),
        modifiedAtMs: stat.mtimeMs,
        isPreviewableImage,
        previewUrl: `/GiveAway/${encSlug}/${encFile}`,
        downloadUrl: `/backend/giveaway/${encSlug}/download/${encFile}`,
      });
    }

    files.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    return {
      files,
      totalFiles: files.length,
      totalSizeBytes,
      updatedAt: latestMs > 0 ? new Date(latestMs).toISOString() : null,
    };
  };

  let lastGiveawayUpstreamPullAt = 0;
  let giveawayUpstreamPullInFlight: Promise<{ ok: boolean; changed: boolean }> | null = null;

  const pullLatestGiveawaysFromUpstreams = async (options?: {
    force?: boolean;
  }): Promise<{ ok: boolean; changed: boolean }> => {
    const peerOrigin = resolveGiveawayPeerOrigin();
    const secret = (process.env.CMS_SYNC_SECRET || '').trim();
    if (!peerOrigin || !secret) {
      return { ok: false, changed: false };
    }
    const now = Date.now();
    if (!options?.force && now - lastGiveawayUpstreamPullAt < 15_000) {
      return { ok: true, changed: false };
    }
    if (giveawayUpstreamPullInFlight) return giveawayUpstreamPullInFlight;

    giveawayUpstreamPullInFlight = (async () => {
      try {
        lastGiveawayUpstreamPullAt = Date.now();
        const res = await fetch(`${peerOrigin}/backend/giveaway/sync-manifest`, {
          headers: {
            Accept: 'application/json',
            'X-PFD-Sync-Secret': secret,
            'X-PFD-Instance-Id': GIVEAWAY_INSTANCE_ID,
          },
          signal: AbortSignal.timeout(25_000),
        });
        if (res.headers.get('x-pfd-instance-id') === GIVEAWAY_INSTANCE_ID) {
          selfLoopDetectedOrigin = peerOrigin;
          return { ok: true, changed: false };
        }
        let usingPublicFallback = false;
        let json: {
          version?: number;
          updatedAt?: number;
          folders?: unknown[];
          deletedFolders?: Record<string, number>;
          deletedFiles?: Record<string, number>;
          fileManifest?: Array<{
            slug: string;
            name: string;
            sizeBytes: number;
            modifiedAtMs: number;
          }>;
        };

        if (res.ok) {
          json = (await res.json()) as typeof json;
        } else if (res.status === 404) {
          // Graceful fallback when peer has not yet deployed /backend/giveaway/sync-manifest
          usingPublicFallback = true;
          const pubRes = await fetch(`${peerOrigin}/backend/giveaways`, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(10000),
          });
          if (!pubRes.ok) return { ok: false, changed: false };
          const pubJson = (await pubRes.json()) as { folders?: Array<Record<string, unknown>> };
          const pubFolders = Array.isArray(pubJson.folders) ? pubJson.folders : [];
          const fileManifest: Array<{
            slug: string;
            name: string;
            sizeBytes: number;
            modifiedAtMs: number;
          }> = [];
          for (const pf of pubFolders) {
            const pSlug = typeof pf.slug === 'string' ? pf.slug.trim() : '';
            if (!SAFE_GIVEAWAY_SLUG_RE.test(pSlug)) continue;
            const detailRes = await fetch(
              `${peerOrigin}/backend/giveaway/${encodeURIComponent(pSlug)}`,
              {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(10000),
              }
            ).catch(() => null);
            if (!detailRes || !detailRes.ok) continue;
            const detail = (await detailRes.json()) as {
              files?: Array<{ name?: string; sizeBytes?: number; modifiedAt?: string; modifiedAtMs?: number }>;
            };
            if (!Array.isArray(detail.files)) continue;
            for (const f of detail.files) {
              if (!f || typeof f.name !== 'string') continue;
              const modMs =
                typeof f.modifiedAtMs === 'number' && Number.isFinite(f.modifiedAtMs)
                  ? f.modifiedAtMs
                  : typeof f.modifiedAt === 'string'
                    ? Date.parse(f.modifiedAt) || 0
                    : 0;
              fileManifest.push({
                slug: pSlug,
                name: f.name,
                sizeBytes: Number(f.sizeBytes || 0),
                modifiedAtMs: Math.round(modMs),
              });
            }
          }
          json = {
            version: 2,
            updatedAt: Date.now(),
            folders: pubFolders,
            deletedFolders: {},
            deletedFiles: {},
            fileManifest,
          };
        } else {
          return { ok: false, changed: false };
        }
        const incomingState = parseGiveawayCatalogState(json);
        let anyChanged = false;

        const mergedResult = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const localState = await readGiveawayCatalogState();
          const merged = mergeGiveawayCatalogStates(localState, incomingState);
          if (merged.changed) {
            anyChanged = true;
            await writeGiveawayCatalogState(merged.state, { skipRelay: true, action: 'sync' });
          }
          await pruneDeletedGiveawaysOnDisk(merged.state);
          return merged;
        });

        // Pull missing or newer files from peer manifest (skipping tombstoned files/folders)
        const remoteFiles = Array.isArray(json.fileManifest) ? json.fileManifest : [];
        const remoteFileMap = new Map<string, { slug: string; name: string; sizeBytes: number; modifiedAtMs: number }>();
        for (const rf of remoteFiles) {
          if (!rf || typeof rf.slug !== 'string' || typeof rf.name !== 'string') continue;
          if (!SAFE_GIVEAWAY_SLUG_RE.test(rf.slug)) continue;
          const baseName = path.basename(rf.name);
          if (!baseName || baseName.startsWith('.') || baseName !== rf.name) continue;
          const slugKey = normalizeGiveawaySlugKey(rf.slug);
          if (mergedResult.state.deletedFolders[slugKey]) continue;
          const fileKey = makeGiveawayFileTombstoneKey(slugKey, baseName);
          remoteFileMap.set(fileKey, {
            slug: rf.slug,
            name: baseName,
            sizeBytes: Number(rf.sizeBytes || 0),
            modifiedAtMs: Number(rf.modifiedAtMs || 0),
          });

          const delMs = mergedResult.state.deletedFiles[fileKey] || 0;
          if (delMs > 0 && rf.modifiedAtMs <= delMs) continue;

          const pubDir = path.resolve(GIVEAWAY_ROOT_DIR, rf.slug);
          const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, rf.slug);
          const pubFile = path.resolve(pubDir, baseName);
          const mirrorFile = path.resolve(mirrorDir, baseName);
          if (!pubFile.startsWith(pubDir + path.sep) || !mirrorFile.startsWith(mirrorDir + path.sep)) continue;

          const [mirrorStat, pubStat] = await Promise.all([
            fs.stat(mirrorFile).catch(() => null),
            fs.stat(pubFile).catch(() => null),
          ]);
          const localStat = mirrorStat?.isFile() ? mirrorStat : pubStat?.isFile() ? pubStat : null;
          if (localStat && (!pubStat?.isFile() || pubStat.size !== localStat.size) && mirrorStat?.isFile()) {
            await fs.mkdir(pubDir, { recursive: true }).catch(() => {});
            await atomicCopyFile(mirrorFile, pubFile, mirrorStat.mtimeMs).catch(() => {});
          }
          const needsDownload =
            !localStat?.isFile() ||
            (rf.modifiedAtMs > localStat.mtimeMs + 1000 && rf.sizeBytes !== localStat.size);
          if (!needsDownload) continue;

          const downloadUrl = usingPublicFallback
            ? `${peerOrigin}/backend/giveaway/${encodeURIComponent(rf.slug)}/download/${encodeURIComponent(baseName)}`
            : `${peerOrigin}/backend/giveaway/sync-file/${encodeURIComponent(rf.slug)}/${encodeURIComponent(baseName)}`;
          const fileRes = await fetch(downloadUrl, {
            headers: usingPublicFallback ? {} : { 'X-PFD-Sync-Secret': secret },
            signal: AbortSignal.timeout(15 * 60 * 1000),
          }).catch(() => null);
          if (!fileRes || !fileRes.ok || !fileRes.body) continue;
          await fs.mkdir(GIVEAWAY_TMP_DIR, { recursive: true });
          const tmpDownload = path.resolve(
            GIVEAWAY_TMP_DIR,
            `pull-${crypto.randomBytes(8).toString('hex')}.part`
          );
          try {
            const webReadable = Readable.fromWeb(
              fileRes.body as unknown as import('stream/web').ReadableStream
            );
            const written = await streamReadableToFile(webReadable, tmpDownload, { flags: 'w' });
            if (written === 0) continue;
            await installTempFileToGiveawayDirs(
              tmpDownload,
              pubDir,
              mirrorDir,
              baseName,
              rf.modifiedAtMs > 0 ? rf.modifiedAtMs : undefined
            );
            anyChanged = true;
          } finally {
            await fs.unlink(tmpDownload).catch(() => {});
          }
        }

        // Push back winning local catalog state if local side had newer edits/deletions
        if (mergedResult.localWins) {
          void relayGiveawayCatalogToPeer(mergedResult.state);
        }

        // Queue missing/newer local files sequentially (smallest first) to prevent concurrent duplicate pushes
        for (const folder of mergedResult.state.folders) {
          const scanned = await scanGiveawayFolder(folder.slug);
          for (const f of scanned.files) {
            const fileKey = makeGiveawayFileTombstoneKey(folder.slug, f.name);
            const delMs = mergedResult.state.deletedFiles[fileKey] || 0;
            if (delMs > 0 && f.modifiedAtMs <= delMs) continue;
            const remoteEntry = remoteFileMap.get(fileKey);
            const sameSize = Boolean(remoteEntry && remoteEntry.sizeBytes === f.sizeBytes);
            if (!remoteEntry || (!sameSize && f.modifiedAtMs > remoteEntry.modifiedAtMs + 1000)) {
              const resolvedLocal = await resolveGiveawayLocalFilePath(folder.slug, f.name);
              if (resolvedLocal && resolvedLocal.stat.size > 0) {
                enqueueGiveawayFilePush({
                  slug: folder.slug,
                  filename: f.name,
                  filePath: resolvedLocal.filePath,
                  ts: Math.round(f.modifiedAtMs || Date.now()),
                  sizeBytes: resolvedLocal.stat.size,
                });
              }
            }
          }
        }

        if (anyChanged) {
          invalidateGiveawayCaches();
          broadcastCmsEvent('giveaway_updated', { action: 'sync', slug: null, updatedAt: Date.now() });
        }
        return { ok: true, changed: anyChanged };
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        const errMsg = err instanceof Error ? err.message : String(err);
        if (errName === 'TimeoutError' || errName === 'AbortError') {
          console.info(`[giveaway-upstream-sync] Peer ${peerOrigin} timed out (will retry on next cycle).`);
        } else {
          console.warn(`[giveaway-upstream-sync] Failed: ${errMsg}`);
        }
        return { ok: false, changed: false };
      } finally {
        giveawayUpstreamPullInFlight = null;
      }
    })();

    return giveawayUpstreamPullInFlight;
  };

  triggerGiveawayUpstreamPull = pullLatestGiveawaysFromUpstreams;

  // Reconcile repo vs dataDir giveaways.json & prune tombstones cleanly on boot (never seeds sample files)
  void withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
    const state = await readGiveawayCatalogState();
    await pruneDeletedGiveawaysOnDisk(state);
    await syncGiveawayDirsBidirectional(state);
  }).catch(() => {});

  // Public: list visible GiveAway folders with live file counts (5s single-flight RAM cache to prevent disk I/O spikes)
  app.get('/backend/giveaways', async (req: Request, res: Response) => {
    try {
      const now = Date.now();
      let payload =
        giveawayListCache && now - giveawayListCache.builtAt < GIVEAWAY_CACHE_TTL_MS
          ? giveawayListCache
          : null;
      if (!payload) {
        payload = await giveawaySingleFlight.run('list', async () => {
          const freshNow = Date.now();
          if (giveawayListCache && freshNow - giveawayListCache.builtAt < GIVEAWAY_CACHE_TTL_MS) {
            return giveawayListCache;
          }
          const catalog = await readGiveawayCatalog();
          const visible = catalog.filter((f) => f.isVisible !== false);
          const folders = await Promise.all(
            visible.map(async (entry) => {
              const scanned = await scanGiveawayFolder(entry.slug);
              return {
                ...entry,
                totalFiles: scanned.totalFiles,
                totalSizeBytes: scanned.totalSizeBytes,
                updatedAt: scanned.updatedAt || entry.updatedAt || null,
              };
            })
          );
          const built = await buildSerializedPayload({ folders });
          giveawayListCache = built;
          return built;
        });
      }
      safeSetHeader(res, 'Cache-Control', 'no-store, must-revalidate');
      sendCachedBufferResponse(req, res, payload);
    } catch {
      res.status(500).json({ error: 'GIVEAWAY_LIST_FAILED' });
    }
  });

  // Protected peer sync manifest: returns full catalog + tombstones + file list
  // Must be registered BEFORE /backend/giveaway/:slug so Express does not shadow it.
  app.get('/backend/giveaway/sync-manifest', async (req: Request, res: Response) => {
    try {
      if (!(process.env.CMS_SYNC_SECRET || '').trim()) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      if (!isValidRelaySyncSecret(req)) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }
      const state = await readGiveawayCatalogState();
      const fileManifest: Array<{
        slug: string;
        name: string;
        sizeBytes: number;
        modifiedAtMs: number;
      }> = [];
      for (const folder of state.folders) {
        const scanned = await scanGiveawayFolder(folder.slug);
        for (const f of scanned.files) {
          fileManifest.push({
            slug: folder.slug,
            name: f.name,
            sizeBytes: f.sizeBytes,
            modifiedAtMs: Math.round(f.modifiedAtMs || 0),
          });
        }
      }
      safeSetHeader(res, 'Cache-Control', 'no-store');
      safeSetHeader(res, 'X-PFD-Instance-Id', GIVEAWAY_INSTANCE_ID);
      res.json({
        ...state,
        fileManifest,
      });
    } catch {
      res.status(500).json({ error: 'GIVEAWAY_MANIFEST_FAILED' });
    }
  });

  // Protected peer sync file fetch: streams file bytes (including hidden draft folders)
  app.get('/backend/giveaway/sync-file/:slug/:filename', async (req: Request, res: Response) => {
    try {
      if (!(process.env.CMS_SYNC_SECRET || '').trim()) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      if (!isValidRelaySyncSecret(req)) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }
      const slug = String(req.params.slug || '').trim();
      const rawName = String(req.params.filename || '');
      const baseName = path.basename(rawName);
      if (!SAFE_GIVEAWAY_SLUG_RE.test(slug) || !baseName || baseName.startsWith('.') || baseName !== rawName) {
        res.status(400).json({ error: 'INVALID_REQUEST' });
        return;
      }
      const pubFile = path.resolve(GIVEAWAY_ROOT_DIR, slug, baseName);
      const mirrorFile = path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug, baseName);
      if (
        !pubFile.startsWith(GIVEAWAY_ROOT_DIR + path.sep) ||
        !mirrorFile.startsWith(GIVEAWAY_DATA_ROOT_DIR + path.sep)
      ) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }
      const pubStat = await fs.stat(pubFile).catch(() => null);
      if (pubStat?.isFile()) {
        res.sendFile(pubFile);
        return;
      }
      const mirrorStat = await fs.stat(mirrorFile).catch(() => null);
      if (mirrorStat?.isFile()) {
        res.sendFile(mirrorFile);
        return;
      }
      res.status(404).json({ error: 'FILE_NOT_FOUND' });
    } catch {
      res.status(404).json({ error: 'FILE_NOT_FOUND' });
    }
  });

  // Public: read specific GiveAway folder (5s single-flight RAM cache to prevent disk I/O spikes)
  app.get('/backend/giveaway/:slug', async (req: Request, res: Response) => {
    try {
      const rawSlug = String(req.params.slug || '').trim();
      const normalizedKey = rawSlug.toLowerCase().replace(/[\s-]+/g, '');
      const catalog = await readGiveawayCatalog();
      const entry = catalog.find(
        (f) =>
          f.slug.toLowerCase() === rawSlug.toLowerCase() ||
          f.id.toLowerCase() === rawSlug.toLowerCase() ||
          f.slug.toLowerCase().replace(/[\s-]+/g, '') === normalizedKey
      );
      if (!entry || entry.isVisible === false) {
        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.status(404).json({ error: 'FOLDER_NOT_FOUND' });
        return;
      }
      const cacheKey = entry.slug.toLowerCase();
      const now = Date.now();
      const existingCached = giveawayFolderCache.get(cacheKey);
      let payload =
        existingCached && now - existingCached.builtAt < GIVEAWAY_CACHE_TTL_MS
          ? existingCached
          : null;
      if (!payload) {
        payload = await giveawaySingleFlight.run(`folder:${cacheKey}`, async () => {
          const fresh = giveawayFolderCache.get(cacheKey);
          if (fresh && Date.now() - fresh.builtAt < GIVEAWAY_CACHE_TTL_MS) {
            return fresh;
          }
          const scanned = await scanGiveawayFolder(entry.slug);
          const built = await buildSerializedPayload({
            folderPath: `/GiveAway/${entry.slug}`,
            slug: entry.slug,
            displayName: entry.titleTh || entry.titleEn || entry.slug,
            displayNameTh: entry.titleTh,
            displayNameEn: entry.titleEn,
            totalFiles: scanned.totalFiles,
            totalSizeBytes: scanned.totalSizeBytes,
            updatedAt: scanned.updatedAt || entry.updatedAt || null,
            files: scanned.files,
          });
          if (giveawayFolderCache.size > 100) {
            const oldestKey = giveawayFolderCache.keys().next().value;
            if (oldestKey) giveawayFolderCache.delete(oldestKey);
          }
          giveawayFolderCache.set(cacheKey, built);
          return built;
        });
      }
      safeSetHeader(res, 'Cache-Control', 'no-store, must-revalidate');
      safeSetHeader(res, 'X-Content-Type-Options', 'nosniff');
      sendCachedBufferResponse(req, res, payload);
    } catch {
      res.status(500).json({ error: 'FOLDER_READ_FAILED' });
    }
  });

  // Public: serve GiveAway static preview/asset from persistent DATA_DIR/giveaways when public/GiveAway is empty
  app.get('/GiveAway/:slug/:filename', async (req: Request, res: Response, next) => {
    try {
      const rawSlug = String(req.params.slug || '').trim();
      const rawName = String(req.params.filename || '');
      const normalizedKey = rawSlug.toLowerCase().replace(/[\s-]+/g, '');
      const catalog = await readGiveawayCatalog();
      const entry = catalog.find(
        (f) =>
          f.slug.toLowerCase() === rawSlug.toLowerCase() ||
          f.id.toLowerCase() === rawSlug.toLowerCase() ||
          f.slug.toLowerCase().replace(/[\s-]+/g, '') === normalizedKey
      );
      if (!entry || entry.isVisible === false) {
        next();
        return;
      }
      const resolved = await resolveGiveawayLocalFilePath(entry.slug, rawName);
      if (!resolved) {
        next();
        return;
      }
      safeSetHeader(res, 'X-Content-Type-Options', 'nosniff');
      safeSetHeader(res, 'Cache-Control', 'public, max-age=300');
      res.sendFile(resolved.filePath);
    } catch {
      next();
    }
  });

  // Public: download a specific file safely from a GiveAway folder
  app.get('/backend/giveaway/:slug/download/:filename', async (req: Request, res: Response) => {
    try {
      const rawSlug = String(req.params.slug || '').trim();
      const normalizedKey = rawSlug.toLowerCase().replace(/[\s-]+/g, '');
      const catalog = await readGiveawayCatalog();
      const entry = catalog.find(
        (f) =>
          f.slug.toLowerCase() === rawSlug.toLowerCase() ||
          f.id.toLowerCase() === rawSlug.toLowerCase() ||
          f.slug.toLowerCase().replace(/[\s-]+/g, '') === normalizedKey
      );
      if (!entry || entry.isVisible === false) {
        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.status(404).json({ error: 'FOLDER_NOT_FOUND' });
        return;
      }
      const rawName = String(req.params.filename || '');
      const baseName = path.basename(rawName);
      if (!baseName || baseName.startsWith('.') || baseName !== rawName) {
        res.status(400).json({ error: 'INVALID_FILENAME' });
        return;
      }
      const dir = path.resolve(GIVEAWAY_ROOT_DIR, entry.slug);
      const dataMirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, entry.slug);
      const targetPath = path.resolve(dir, baseName);
      const mirrorPath = path.resolve(dataMirrorDir, baseName);
      if (
        !targetPath.startsWith(dir + path.sep) ||
        !mirrorPath.startsWith(dataMirrorDir + path.sep)
      ) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }
      let sendPath = targetPath;
      let stat = await fs.stat(targetPath).catch(() => null);
      if (!stat?.isFile()) {
        stat = await fs.stat(mirrorPath).catch(() => null);
        if (stat?.isFile()) {
          sendPath = mirrorPath;
          await fs.mkdir(dir, { recursive: true }).catch(() => {});
          await fs.copyFile(mirrorPath, targetPath).catch(() => {});
        }
      }
      if (!stat || !stat.isFile()) {
        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.status(404).json({ error: 'FILE_NOT_FOUND' });
        return;
      }
      safeSetHeader(res, 'X-Content-Type-Options', 'nosniff');
      safeSetHeader(res, 'Cache-Control', 'public, max-age=300');
      const fallbackAscii = baseName.replace(/[^\x20-\x7E]/g, '_');
      safeSetHeader(
        res,
        'Content-Disposition',
        `attachment; filename="${fallbackAscii}"; filename*=UTF-8''${encodeURIComponent(baseName)}`
      );
      res.sendFile(sendPath);
    } catch {
      res.status(404).json({ error: 'FILE_NOT_FOUND' });
    }
  });

  // Admin: list all GiveAway folders including hidden and their files (syncs with peer if configured)
  app.get('/backend/admin/giveaways', requireAdminRole, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const forceSync = String(req.query.sync || '') === '1';
      if (forceSync) {
        await pullLatestGiveawaysFromUpstreams({ force: true }).catch(() => {});
      } else {
        void pullLatestGiveawaysFromUpstreams().catch(() => {});
      }
      const catalog = await readGiveawayCatalog();
      const folders = await Promise.all(
        catalog.map(async (entry) => {
          const scanned = await scanGiveawayFolder(entry.slug);
          return {
            ...entry,
            totalFiles: scanned.totalFiles,
            totalSizeBytes: scanned.totalSizeBytes,
            updatedAt: scanned.updatedAt || entry.updatedAt || null,
            files: scanned.files,
          };
        })
      );
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({ folders, syncConfigured: isGiveawayPeerSyncConfigured() });
    } catch {
      res.status(500).json({ error: 'ADMIN_GIVEAWAY_LIST_FAILED' });
    }
  });

  // Admin: create new GiveAway folder
  app.post('/backend/admin/giveaways', requireAdminRole, express.json({ limit: '2mb' }), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const slug = String(body.slug || '').trim();
      if (!SAFE_GIVEAWAY_SLUG_RE.test(slug)) {
        res.status(400).json({
          error: 'INVALID_SLUG',
          message: 'Slug ต้องเป็นภาษาอังกฤษ ตัวเลข ขีดกลาง หรือขีดล่าง ความยาว 2–64 ตัวอักษร',
        });
        return;
      }
      const result = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
        const state = await readGiveawayCatalogState();
        if (state.folders.some((f) => f.slug.toLowerCase() === slug.toLowerCase())) {
          return { conflict: true as const };
        }
        const titleTh = String(body.titleTh || body.titleEn || slug).trim().slice(0, 120);
        const titleEn = String(body.titleEn || titleTh).trim().slice(0, 120);
        const rawAccent = String(body.accent || 'blue').trim();
        const accent: GiveawayAccent = ALLOWED_GIVEAWAY_ACCENTS.has(rawAccent as GiveawayAccent)
          ? (rawAccent as GiveawayAccent)
          : 'blue';
        const upserted = upsertGiveawayFolder(state, {
          id: slug.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          slug,
          titleTh,
          titleEn,
          descriptionTh: String(body.descriptionTh || '').trim().slice(0, 400),
          descriptionEn: String(body.descriptionEn || '').trim().slice(0, 400),
          badgeTh: String(body.badgeTh || '').trim().slice(0, 60),
          badgeEn: String(body.badgeEn || '').trim().slice(0, 60),
          accent,
          order: Number.isFinite(Number(body.order)) ? Number(body.order) : state.folders.length + 1,
          isVisible: body.isVisible !== false,
        });
        await Promise.all([
          fs.mkdir(path.resolve(GIVEAWAY_ROOT_DIR, slug), { recursive: true }),
          fs.mkdir(path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug), { recursive: true }),
        ]);
        await writeGiveawayCatalogState(upserted.state, { action: 'create', slug: upserted.entry.slug });
        return { conflict: false as const, entry: upserted.entry };
      });
      if (result.conflict) {
        res.status(409).json({
          error: 'DUPLICATE_SLUG',
          message: 'มีโฟลเดอร์ชื่อ Slug นี้อยู่แล้ว',
        });
        return;
      }
      res.status(201).json({ folder: result.entry });
    } catch {
      res.status(500).json({ error: 'CREATE_FOLDER_FAILED', message: 'ไม่สามารถสร้างโฟลเดอร์ได้' });
    }
  });

  // Admin: update GiveAway folder metadata
  app.put('/backend/admin/giveaways/:id', requireAdminRole, express.json({ limit: '2mb' }), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const targetId = String(req.params.id || '').trim();
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
        const state = await readGiveawayCatalogState();
        const current = state.folders.find((f) => f.id === targetId || f.slug === targetId);
        if (!current) return null;
        const rawAccent = typeof body.accent === 'string' ? body.accent.trim() : current.accent || 'blue';
        const accent: GiveawayAccent = ALLOWED_GIVEAWAY_ACCENTS.has(rawAccent as GiveawayAccent)
          ? (rawAccent as GiveawayAccent)
          : 'blue';
        const upserted = upsertGiveawayFolder(state, {
          id: current.id,
          slug: current.slug,
          titleTh:
            typeof body.titleTh === 'string' ? body.titleTh.trim().slice(0, 120) : current.titleTh,
          titleEn:
            typeof body.titleEn === 'string' ? body.titleEn.trim().slice(0, 120) : current.titleEn,
          descriptionTh:
            typeof body.descriptionTh === 'string'
              ? body.descriptionTh.trim().slice(0, 400)
              : current.descriptionTh,
          descriptionEn:
            typeof body.descriptionEn === 'string'
              ? body.descriptionEn.trim().slice(0, 400)
              : current.descriptionEn,
          badgeTh:
            typeof body.badgeTh === 'string' ? body.badgeTh.trim().slice(0, 60) : current.badgeTh,
          badgeEn:
            typeof body.badgeEn === 'string' ? body.badgeEn.trim().slice(0, 60) : current.badgeEn,
          accent,
          order:
            body.order !== undefined && Number.isFinite(Number(body.order))
              ? Number(body.order)
              : current.order,
          isVisible: typeof body.isVisible === 'boolean' ? body.isVisible : current.isVisible,
        });
        await writeGiveawayCatalogState(upserted.state, { action: 'update', slug: upserted.entry.slug });
        return upserted.entry;
      });
      if (!updated) {
        res.status(404).json({ error: 'FOLDER_NOT_FOUND', message: 'ไม่พบโฟลเดอร์ที่ต้องการแก้ไข' });
        return;
      }
      res.json({ folder: updated });
    } catch {
      res.status(500).json({ error: 'UPDATE_FOLDER_FAILED', message: 'ไม่สามารถบันทึกการแก้ไขได้' });
    }
  });

  // Admin: remove GiveAway folder with tombstone so it never resurrects on sync
  app.delete('/backend/admin/giveaways/:id', requireAdminRole, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const targetId = String(req.params.id || '').trim();
      const removed = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
        const state = await readGiveawayCatalogState();
        const target = state.folders.find((f) => f.id === targetId || f.slug === targetId);
        if (!target) return null;
        const deleted = markGiveawayFolderDeleted(state, target.slug);
        await writeGiveawayCatalogState(deleted.state, { action: 'delete', slug: target.slug });
        return { target, deletedAtMs: deleted.deletedAtMs };
      });
      if (!removed) {
        res.status(404).json({ error: 'FOLDER_NOT_FOUND', message: 'ไม่พบโฟลเดอร์' });
        return;
      }
      const pubDir = path.resolve(GIVEAWAY_ROOT_DIR, removed.target.slug);
      const dataDirTarget = path.resolve(GIVEAWAY_DATA_ROOT_DIR, removed.target.slug);
      await Promise.all([
        pubDir.startsWith(GIVEAWAY_ROOT_DIR + path.sep)
          ? fs.rm(pubDir, { recursive: true, force: true }).catch(() => {})
          : Promise.resolve(),
        dataDirTarget.startsWith(GIVEAWAY_DATA_ROOT_DIR + path.sep)
          ? fs.rm(dataDirTarget, { recursive: true, force: true }).catch(() => {})
          : Promise.resolve(),
      ]);
      void relayGiveawayFileOpToPeer({
        op: 'delete_folder',
        slug: removed.target.slug,
        ts: removed.deletedAtMs,
      });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'DELETE_FOLDER_FAILED', message: 'ไม่สามารถลบโฟลเดอร์ได้' });
    }
  });

  // Admin: stream file directly to disk into public/GiveAway/<slug>/ + data/giveaways/<slug>/ (no size limit)
  app.post(
    '/backend/admin/giveaways/:slug/upload',
    requireAdminRole,
    async (req: AuthenticatedRequest, res: Response) => {
      let tmpPath: string | null = null;
      try {
        const rawSlug = String(req.params.slug || '').trim();
        const catalog = await readGiveawayCatalog();
        const entry = catalog.find((f) => f.slug === rawSlug || f.id === rawSlug);
        if (!entry) {
          res.status(404).json({ error: 'FOLDER_NOT_FOUND', message: 'ไม่พบโฟลเดอร์ปลายทาง' });
          return;
        }
        const rawHeaderName =
          typeof req.headers['x-file-name'] === 'string'
            ? decodeURIComponent(req.headers['x-file-name'])
            : 'file';
        const baseName = path.basename(rawHeaderName).replace(/[^\w.\-\u0E00-\u0E7F ]+/g, '_').trim();
        const ext = path.extname(baseName).toLowerCase();
        if (!baseName || baseName.startsWith('.') || !ALLOWED_GIVEAWAY_EXTS.has(ext)) {
          res.status(400).json({
            error: 'UNSUPPORTED_FILE_TYPE',
            message: `ไม่รองรับนามสกุลไฟล์ ${ext || '(ไม่มี)'} กรุณาใช้นามสกุลไฟล์ที่ปลอดภัย เช่น PDF, JPG, PNG, ZIP, ICS, TXT`,
          });
          return;
        }
        const dir = path.resolve(GIVEAWAY_ROOT_DIR, entry.slug);
        const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, entry.slug);
        const targetPath = path.resolve(dir, baseName);
        const mirrorPath = path.resolve(mirrorDir, baseName);
        if (
          !targetPath.startsWith(dir + path.sep) ||
          !mirrorPath.startsWith(mirrorDir + path.sep)
        ) {
          res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'ชื่อไฟล์ไม่ปลอดภัย' });
          return;
        }
        await fs.mkdir(GIVEAWAY_TMP_DIR, { recursive: true });
        tmpPath = path.resolve(
          GIVEAWAY_TMP_DIR,
          `up-${crypto.randomBytes(8).toString('hex')}.part`
        );
        const bytesWritten = await streamReadableToFile(req, tmpPath, { flags: 'w' });
        if (bytesWritten === 0) {
          res.status(400).json({ error: 'EMPTY_FILE', message: 'ไม่พบข้อมูลไฟล์ที่อัปโหลด' });
          return;
        }
        const uploadTs = Date.now();
        const installed = await installTempFileToGiveawayDirs(
          tmpPath,
          dir,
          mirrorDir,
          baseName,
          uploadTs
        );
        await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const freshState = await readGiveawayCatalogState();
          const nextState = clearGiveawayFileDeleted(freshState, entry.slug, baseName, uploadTs);
          await writeGiveawayCatalogState(nextState, { action: 'upload', slug: entry.slug });
        });
        void relayGiveawayFileOpToPeer({
          op: 'upload',
          slug: entry.slug,
          filename: baseName,
          filePath: installed.pubFile,
          ts: uploadTs,
        });
        res.status(201).json({ ok: true, filename: baseName, sizeBytes: installed.sizeBytes });
      } catch {
        res.status(500).json({ error: 'UPLOAD_FAILED', message: 'อัปโหลดไฟล์ไม่สำเร็จ' });
      } finally {
        if (tmpPath) await fs.unlink(tmpPath).catch(() => {});
      }
    }
  );

  // Admin: chunked streaming upload (supports arbitrarily large files & bypasses proxy body limits)
  app.post(
    '/backend/admin/giveaways/:slug/upload-chunk',
    requireAdminRole,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const rawSlug = String(req.params.slug || '').trim();
        const catalog = await readGiveawayCatalog();
        const entry = catalog.find((f) => f.slug === rawSlug || f.id === rawSlug);
        if (!entry) {
          res.status(404).json({ error: 'FOLDER_NOT_FOUND', message: 'ไม่พบโฟลเดอร์ปลายทาง' });
          return;
        }
        const uploadId = String(req.headers['x-upload-id'] || '').trim();
        if (!SAFE_GIVEAWAY_UPLOAD_ID_RE.test(uploadId)) {
          res.status(400).json({ error: 'INVALID_UPLOAD_ID', message: 'รหัสการอัปโหลดไม่ถูกต้อง' });
          return;
        }
        const chunkIndex = Number(req.headers['x-chunk-index']);
        const chunkTotal = Number(req.headers['x-chunk-total']);
        const chunkOffsetHeader = req.headers['x-chunk-offset'];
        const chunkOffset =
          chunkOffsetHeader !== undefined ? Number(chunkOffsetHeader) : NaN;
        if (
          !Number.isInteger(chunkIndex) ||
          !Number.isInteger(chunkTotal) ||
          chunkIndex < 0 ||
          chunkTotal < 1 ||
          chunkIndex >= chunkTotal
        ) {
          res.status(400).json({ error: 'INVALID_CHUNK_INDEX', message: 'ลำดับชิ้นส่วนไฟล์ไม่ถูกต้อง' });
          return;
        }
        const rawHeaderName =
          typeof req.headers['x-file-name'] === 'string'
            ? decodeURIComponent(req.headers['x-file-name'])
            : 'file';
        const baseName = path.basename(rawHeaderName).replace(/[^\w.\-\u0E00-\u0E7F ]+/g, '_').trim();
        const ext = path.extname(baseName).toLowerCase();
        if (!baseName || baseName.startsWith('.') || !ALLOWED_GIVEAWAY_EXTS.has(ext)) {
          res.status(400).json({
            error: 'UNSUPPORTED_FILE_TYPE',
            message: `ไม่รองรับนามสกุลไฟล์ ${ext || '(ไม่มี)'} กรุณาใช้นามสกุลไฟล์ที่ปลอดภัย เช่น PDF, JPG, PNG, ZIP, ICS, TXT`,
          });
          return;
        }
        const dir = path.resolve(GIVEAWAY_ROOT_DIR, entry.slug);
        const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, entry.slug);
        const targetPath = path.resolve(dir, baseName);
        const mirrorPath = path.resolve(mirrorDir, baseName);
        if (
          !targetPath.startsWith(dir + path.sep) ||
          !mirrorPath.startsWith(mirrorDir + path.sep)
        ) {
          res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'ชื่อไฟล์ไม่ปลอดภัย' });
          return;
        }

        await fs.mkdir(GIVEAWAY_TMP_DIR, { recursive: true });
        const partPath = path.resolve(GIVEAWAY_TMP_DIR, `chunk-${entry.slug}-${uploadId}.part`);
        if (!partPath.startsWith(GIVEAWAY_TMP_DIR + path.sep)) {
          res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'ตำแหน่งไฟล์ชั่วคราวไม่ปลอดภัย' });
          return;
        }

        const result = await withFileLock(partPath, async () => {
          const writeOpts: { flags: 'w' | 'a' | 'r+'; start?: number } =
            chunkIndex === 0
              ? { flags: 'w' }
              : Number.isFinite(chunkOffset) && chunkOffset >= 0
                ? { flags: 'r+', start: chunkOffset }
                : { flags: 'a' };

          if (writeOpts.flags === 'r+') {
            const exists = await fs.stat(partPath).catch(() => null);
            if (!exists?.isFile()) {
              throw new Error('MISSING_UPLOAD_SESSION');
            }
          }

          const receivedBytes = await streamReadableToFile(req, partPath, writeOpts);
          const partStat = await fs.stat(partPath);
          const isFinal = chunkIndex === chunkTotal - 1;
          if (!isFinal) {
            return { isFinal: false as const, receivedBytes, currentSizeBytes: partStat.size };
          }
          if (partStat.size === 0) {
            await fs.unlink(partPath).catch(() => {});
            throw new Error('EMPTY_FILE');
          }
          const uploadTs = Date.now();
          try {
            const installed = await installTempFileToGiveawayDirs(
              partPath,
              dir,
              mirrorDir,
              baseName,
              uploadTs
            );
            return {
              isFinal: true as const,
              sizeBytes: installed.sizeBytes,
              pubFile: installed.pubFile,
              uploadTs,
            };
          } finally {
            await fs.unlink(partPath).catch(() => {});
          }
        });

        if (!result.isFinal) {
          res.status(200).json({
            ok: true,
            uploadId,
            chunkIndex,
            receivedBytes: result.receivedBytes,
            currentSizeBytes: result.currentSizeBytes,
          });
          return;
        }

        await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const freshState = await readGiveawayCatalogState();
          const nextState = clearGiveawayFileDeleted(freshState, entry.slug, baseName, result.uploadTs);
          await writeGiveawayCatalogState(nextState, { action: 'upload', slug: entry.slug });
        });
        void relayGiveawayFileOpToPeer({
          op: 'upload',
          slug: entry.slug,
          filename: baseName,
          filePath: result.pubFile,
          ts: result.uploadTs,
        });
        res.status(201).json({ ok: true, filename: baseName, sizeBytes: result.sizeBytes });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'MISSING_UPLOAD_SESSION') {
          res.status(409).json({ error: 'MISSING_UPLOAD_SESSION', message: 'เซสชันการอัปโหลดหมดอายุ กรุณาลองใหม่' });
          return;
        }
        if (msg === 'EMPTY_FILE') {
          res.status(400).json({ error: 'EMPTY_FILE', message: 'ไม่พบข้อมูลไฟล์ที่อัปโหลด' });
          return;
        }
        res.status(500).json({ error: 'UPLOAD_CHUNK_FAILED', message: 'อัปโหลดชิ้นส่วนไฟล์ไม่สำเร็จ' });
      }
    }
  );

  // Admin: clean up cancelled chunked upload partial file
  app.delete(
    '/backend/admin/giveaways/:slug/upload-chunk/:uploadId',
    requireAdminRole,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const rawSlug = String(req.params.slug || '').trim();
        const uploadId = String(req.params.uploadId || '').trim();
        if (!SAFE_GIVEAWAY_SLUG_RE.test(rawSlug) || !SAFE_GIVEAWAY_UPLOAD_ID_RE.test(uploadId)) {
          res.status(400).json({ error: 'INVALID_REQUEST' });
          return;
        }
        const partPath = path.resolve(GIVEAWAY_TMP_DIR, `chunk-${rawSlug}-${uploadId}.part`);
        if (partPath.startsWith(GIVEAWAY_TMP_DIR + path.sep)) {
          await fs.unlink(partPath).catch(() => {});
        }
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'CLEANUP_FAILED' });
      }
    }
  );

  // Admin: delete a specific file with tombstone so it never resurrects on sync
  app.delete(
    '/backend/admin/giveaways/:slug/files/:filename',
    requireAdminRole,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const rawSlug = String(req.params.slug || '').trim();
        const catalog = await readGiveawayCatalog();
        const entry = catalog.find((f) => f.slug === rawSlug || f.id === rawSlug);
        if (!entry) {
          res.status(404).json({ error: 'FOLDER_NOT_FOUND' });
          return;
        }
        const rawName = String(req.params.filename || '');
        const baseName = path.basename(rawName);
        if (!baseName || baseName.startsWith('.') || baseName !== rawName) {
          res.status(400).json({ error: 'INVALID_FILENAME' });
          return;
        }
        const dir = path.resolve(GIVEAWAY_ROOT_DIR, entry.slug);
        const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, entry.slug);
        const targetPath = path.resolve(dir, baseName);
        const mirrorPath = path.resolve(mirrorDir, baseName);
        if (
          !targetPath.startsWith(dir + path.sep) ||
          !mirrorPath.startsWith(mirrorDir + path.sep)
        ) {
          res.status(403).json({ error: 'FORBIDDEN_PATH' });
          return;
        }
        const [pubRes, dataRes] = await Promise.allSettled([
          fs.unlink(targetPath),
          fs.unlink(mirrorPath),
        ]);
        if (pubRes.status === 'rejected' && dataRes.status === 'rejected') {
          res.status(404).json({ error: 'FILE_NOT_FOUND' });
          return;
        }
        const deletedAtMs = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const freshState = await readGiveawayCatalogState();
          const deleted = markGiveawayFileDeleted(freshState, entry.slug, baseName);
          await writeGiveawayCatalogState(deleted.state, { action: 'delete_file', slug: entry.slug });
          return deleted.deletedAtMs;
        });
        void relayGiveawayFileOpToPeer({
          op: 'delete',
          slug: entry.slug,
          filename: baseName,
          ts: deletedAtMs,
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'FILE_NOT_FOUND' });
      }
    }
  );

  // Protected peer relay: merge GiveAway catalog & tombstones deterministically (LWW)
  app.post('/backend/giveaway/relay', express.json({ limit: '2mb' }), async (req: Request, res: Response) => {
    try {
      if (!(process.env.CMS_SYNC_SECRET || '').trim()) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      if (!isValidRelaySyncSecret(req)) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }
      const incomingRaw = req.body as unknown;
      const incomingPayload =
        incomingRaw && typeof incomingRaw === 'object' && !Array.isArray(incomingRaw)
          ? (incomingRaw as Record<string, unknown>)
          : null;
      if (!incomingPayload || !Array.isArray(incomingPayload.folders)) {
        res.status(400).json({ error: 'INVALID_RELAY_PAYLOAD' });
        return;
      }
      const incomingState = parseGiveawayCatalogState(incomingPayload);
      const result = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
        const localState = await readGiveawayCatalogState();
        const merged = mergeGiveawayCatalogStates(localState, incomingState);
        if (merged.changed) {
          await writeGiveawayCatalogState(merged.state, { skipRelay: true, action: 'relay' });
        }
        await pruneDeletedGiveawaysOnDisk(merged.state);
        return merged;
      });
      res.json({ ok: true, count: result.state.folders.length, changed: result.changed });
    } catch {
      res.status(500).json({ error: 'GIVEAWAY_RELAY_FAILED' });
    }
  });

  // Protected peer relay: sync GiveAway file upload/delete/folder delete via streaming (no size limit)
  app.post('/backend/giveaway/relay-file', async (req: Request, res: Response) => {
    let tmpPath: string | null = null;
    try {
      if (!(process.env.CMS_SYNC_SECRET || '').trim()) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      if (!isValidRelaySyncSecret(req)) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }
      const op = String(req.headers['x-pfd-giveaway-op'] || '').trim();
      const slug = decodeURIComponent(String(req.headers['x-pfd-giveaway-slug'] || '').trim());
      const rawTs = Number(req.headers['x-pfd-giveaway-ts'] || 0);
      const opTs = Number.isFinite(rawTs) && rawTs > 0 ? rawTs : Date.now();
      if (!SAFE_GIVEAWAY_SLUG_RE.test(slug)) {
        res.status(400).json({ error: 'INVALID_SLUG' });
        return;
      }
      const pubDir = path.resolve(GIVEAWAY_ROOT_DIR, slug);
      const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug);
      if (
        !pubDir.startsWith(GIVEAWAY_ROOT_DIR + path.sep) ||
        !mirrorDir.startsWith(GIVEAWAY_DATA_ROOT_DIR + path.sep)
      ) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }

      if (op === 'delete_folder') {
        await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const state = await readGiveawayCatalogState();
          const deleted = markGiveawayFolderDeleted(state, slug, opTs);
          await writeGiveawayCatalogState(deleted.state, { skipRelay: true, action: 'delete', slug });
          await pruneDeletedGiveawaysOnDisk(deleted.state);
        });
        res.json({ ok: true });
        return;
      }

      const rawName = decodeURIComponent(String(req.headers['x-pfd-giveaway-file'] || '').trim());
      const baseName = path.basename(rawName);
      if (!baseName || baseName.startsWith('.') || baseName !== rawName) {
        res.status(400).json({ error: 'INVALID_FILENAME' });
        return;
      }
      const pubFile = path.resolve(pubDir, baseName);
      const mirrorFile = path.resolve(mirrorDir, baseName);
      if (
        !pubFile.startsWith(pubDir + path.sep) ||
        !mirrorFile.startsWith(mirrorDir + path.sep)
      ) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }

      if (op === 'delete') {
        await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const state = await readGiveawayCatalogState();
          const deleted = markGiveawayFileDeleted(state, slug, baseName, opTs);
          await writeGiveawayCatalogState(deleted.state, { skipRelay: true, action: 'delete_file', slug });
          await pruneDeletedGiveawaysOnDisk(deleted.state);
        });
        res.json({ ok: true });
        return;
      }

      if (op === 'upload') {
        const ext = path.extname(baseName).toLowerCase();
        if (!ALLOWED_GIVEAWAY_EXTS.has(ext)) {
          res.status(400).json({ error: 'INVALID_FILE' });
          return;
        }
        await fs.mkdir(GIVEAWAY_TMP_DIR, { recursive: true });
        tmpPath = path.resolve(
          GIVEAWAY_TMP_DIR,
          `relay-${crypto.randomBytes(8).toString('hex')}.part`
        );
        const bytesWritten = await streamReadableToFile(req, tmpPath, { flags: 'w' });
        if (bytesWritten === 0) {
          res.status(400).json({ error: 'INVALID_FILE' });
          return;
        }
        const skipStale = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const state = await readGiveawayCatalogState();
          const fileKey = makeGiveawayFileTombstoneKey(slug, baseName);
          const delMs = state.deletedFiles[fileKey] || 0;
          if (delMs > opTs) return true;
          const nextState = clearGiveawayFileDeleted(state, slug, baseName, opTs);
          await writeGiveawayCatalogState(nextState, { skipRelay: true, action: 'upload', slug });
          return false;
        });
        if (!skipStale) {
          await installTempFileToGiveawayDirs(tmpPath, pubDir, mirrorDir, baseName, opTs);
          broadcastCmsEvent('giveaway_updated', { action: 'upload', slug, updatedAt: Date.now() });
        }
        res.json({ ok: true, skipped: skipStale, sizeBytes: bytesWritten });
        return;
      }

      res.status(400).json({ error: 'INVALID_OP' });
    } catch {
      res.status(500).json({ error: 'GIVEAWAY_FILE_RELAY_FAILED' });
    } finally {
      if (tmpPath) await fs.unlink(tmpPath).catch(() => {});
    }
  });

  // Protected peer relay: chunked streaming upload for arbitrarily large files across proxies
  app.post('/backend/giveaway/relay-file-chunk', async (req: Request, res: Response) => {
    try {
      if (!(process.env.CMS_SYNC_SECRET || '').trim()) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      if (!isValidRelaySyncSecret(req)) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }
      const slug = decodeURIComponent(String(req.headers['x-pfd-giveaway-slug'] || '').trim());
      const rawName = decodeURIComponent(String(req.headers['x-pfd-giveaway-file'] || '').trim());
      const baseName = path.basename(rawName);
      const uploadId = String(req.headers['x-upload-id'] || '').trim();
      const chunkIndex = Number(req.headers['x-chunk-index']);
      const chunkTotal = Number(req.headers['x-chunk-total']);
      const chunkOffsetHeader = req.headers['x-chunk-offset'];
      const chunkOffset = chunkOffsetHeader !== undefined ? Number(chunkOffsetHeader) : NaN;
      const rawTs = Number(req.headers['x-pfd-giveaway-ts'] || 0);
      const opTs = Number.isFinite(rawTs) && rawTs > 0 ? rawTs : Date.now();

      if (!SAFE_GIVEAWAY_SLUG_RE.test(slug) || !SAFE_GIVEAWAY_UPLOAD_ID_RE.test(uploadId)) {
        res.status(400).json({ error: 'INVALID_REQUEST' });
        return;
      }
      if (!baseName || baseName.startsWith('.') || baseName !== rawName) {
        res.status(400).json({ error: 'INVALID_FILENAME' });
        return;
      }
      const ext = path.extname(baseName).toLowerCase();
      if (!ALLOWED_GIVEAWAY_EXTS.has(ext)) {
        res.status(400).json({ error: 'INVALID_FILE' });
        return;
      }
      if (
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(chunkTotal) ||
        chunkIndex < 0 ||
        chunkTotal < 1 ||
        chunkIndex >= chunkTotal
      ) {
        res.status(400).json({ error: 'INVALID_CHUNK_INDEX' });
        return;
      }

      const pubDir = path.resolve(GIVEAWAY_ROOT_DIR, slug);
      const mirrorDir = path.resolve(GIVEAWAY_DATA_ROOT_DIR, slug);
      const pubFile = path.resolve(pubDir, baseName);
      const mirrorFile = path.resolve(mirrorDir, baseName);
      if (
        !pubDir.startsWith(GIVEAWAY_ROOT_DIR + path.sep) ||
        !mirrorDir.startsWith(GIVEAWAY_DATA_ROOT_DIR + path.sep) ||
        !pubFile.startsWith(pubDir + path.sep) ||
        !mirrorFile.startsWith(mirrorDir + path.sep)
      ) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }

      await fs.mkdir(GIVEAWAY_TMP_DIR, { recursive: true });
      const partPath = path.resolve(GIVEAWAY_TMP_DIR, `relay-chunk-${slug}-${uploadId}.part`);
      if (!partPath.startsWith(GIVEAWAY_TMP_DIR + path.sep)) {
        res.status(403).json({ error: 'FORBIDDEN_PATH' });
        return;
      }

      const result = await withFileLock(partPath, async () => {
        const writeOpts: { flags: 'w' | 'a' | 'r+'; start?: number } =
          chunkIndex === 0
            ? { flags: 'w' }
            : Number.isFinite(chunkOffset) && chunkOffset >= 0
              ? { flags: 'r+', start: chunkOffset }
              : { flags: 'a' };

        if (writeOpts.flags === 'r+') {
          const exists = await fs.stat(partPath).catch(() => null);
          if (!exists?.isFile()) {
            throw new Error('MISSING_UPLOAD_SESSION');
          }
        }

        const receivedBytes = await streamReadableToFile(req, partPath, writeOpts);
        const partStat = await fs.stat(partPath);
        if (chunkIndex < chunkTotal - 1) {
          return { isFinal: false as const, receivedBytes, currentSizeBytes: partStat.size };
        }
        if (partStat.size === 0) {
          await fs.unlink(partPath).catch(() => {});
          throw new Error('EMPTY_FILE');
        }
        return { isFinal: true as const, partPath, totalBytes: partStat.size };
      });

      if (!result.isFinal) {
        res.json({ ok: true, chunkIndex, receivedBytes: result.receivedBytes });
        return;
      }

      try {
        const skipStale = await withFileLock(GIVEAWAY_CATALOG_FILE, async () => {
          const state = await readGiveawayCatalogState();
          const fileKey = makeGiveawayFileTombstoneKey(slug, baseName);
          const delMs = state.deletedFiles[fileKey] || 0;
          if (delMs > opTs) return true;
          const nextState = clearGiveawayFileDeleted(state, slug, baseName, opTs);
          if (nextState !== state) {
            await writeGiveawayCatalogState(nextState, { skipRelay: true, action: 'upload', slug });
          }
          return false;
        });
        if (!skipStale) {
          await installTempFileToGiveawayDirs(result.partPath, pubDir, mirrorDir, baseName, opTs);
          broadcastCmsEvent('giveaway_updated', { action: 'upload', slug, updatedAt: Date.now() });
        }
        res.json({ ok: true, skipped: skipStale, sizeBytes: result.totalBytes });
      } finally {
        await fs.unlink(result.partPath).catch(() => {});
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'MISSING_UPLOAD_SESSION') {
        res.status(409).json({ error: 'MISSING_UPLOAD_SESSION' });
        return;
      }
      if (msg === 'EMPTY_FILE') {
        res.status(400).json({ error: 'EMPTY_FILE' });
        return;
      }
      res.status(500).json({ error: 'GIVEAWAY_FILE_RELAY_CHUNK_FAILED' });
    }
  });

  app.get('/backend/campaigns/with-dice-with-love/poster', async (req: Request, res: Response) => {
    if (Date.now() < WITH_DICE_CAMPAIGN_REVEAL_MS) {
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.status(403).json({
        error: 'locked',
        revealAt: WITH_DICE_CAMPAIGN_REVEAL_ISO,
      });
      return;
    }
    if (!withDicePosterRamCache) {
      if (!withDicePosterInFlight) {
        withDicePosterInFlight = fs
          .readFile(WITH_DICE_POSTER_PATH)
          .then((buf) => {
            const etag = `"wdwl-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16)}"`;
            const entry = { buf, etag };
            withDicePosterRamCache = entry;
            return entry;
          })
          .catch(() => null)
          .finally(() => {
            withDicePosterInFlight = null;
          });
      }
      await withDicePosterInFlight;
    }
    if (withDicePosterRamCache) {
      safeSetHeader(res, 'Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
      safeSetHeader(res, 'ETag', withDicePosterRamCache.etag);
      if (
        matchesIfNoneMatch(
          typeof req.headers['if-none-match'] === 'string' ? req.headers['if-none-match'] : undefined,
          withDicePosterRamCache.etag
        )
      ) {
        res.status(304).end();
        return;
      }
      res.type('image/jpeg').send(withDicePosterRamCache.buf);
      return;
    }
    safeSetHeader(res, 'Cache-Control', 'public, max-age=86400');
    res.sendFile(WITH_DICE_POSTER_PATH);
  });

  app.use('/assets/aistudio', (req: Request, res: Response, next: NextFunction) => {
    const decodedPath = (() => {
      try {
        return decodeURIComponent(req.path || '');
      } catch {
        return req.path || '';
      }
    })();
    if (
      decodedPath === `/${WITH_DICE_POSTER_FILE}` &&
      Date.now() < WITH_DICE_CAMPAIGN_REVEAL_MS
    ) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({
        error: 'locked',
        revealAt: WITH_DICE_CAMPAIGN_REVEAL_ISO,
      });
      return;
    }
    next();
  });

  // Scope the 15mb JSON parser strictly to authenticated CMS/relay routes to prevent public OOM floods
  app.use(['/backend/admin/cms', '/backend/cms/relay'], express.json({ limit: '15mb' }));
  app.use(express.json({ limit: '2mb' }));
  app.use(
    '/assets/aistudio',
    express.static(aistudioAssetsDir, {
      maxAge: '30d',
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=604800');
      },
    })
  );
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
      },
    })
  );
  app.use(
    '/uploads',
    express.static(dataUploadsDir, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
      },
    })
  );
  const uploadProxyInFlight = new Map<string, Promise<{ buf: Buffer; contentType: string } | null>>();
  const uploadProxyMissCache = new Map<string, number>();
  const UPLOAD_PROXY_MISS_TTL_MS = 60_000;
  // Fallback lookup if file matches a bundled aistudio asset
  app.use('/uploads', async (req: Request, res: Response) => {
    const rel = req.path.replace(/^\/+/, '').replace(/\\/g, '/');
    if (!rel || rel.includes('..')) {
      if (!res.headersSent) res.status(404).type('text/plain; charset=utf-8').send('Not Found');
      return;
    }
    if (res.headersSent || res.writableEnded) return;

    for (const rule of ORPHAN_UPLOAD_FALLBACK_ASSETS) {
      if (rule.match.test(rel)) {
        const assetPath = path.resolve(aistudioAssetsDir, rule.target);
        if (assetPath.startsWith(aistudioAssetsDir + path.sep) && existsSync(assetPath)) {
          safeSetHeader(res, 'Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
          res.sendFile(assetPath, (err) => {
            if (err && !res.headersSent && !res.writableEnded) {
              res.status(404).type('text/plain; charset=utf-8').send('Not Found');
            }
          });
          return;
        }
      }
    }
    const remoteBase = (
      process.env.REMOTE_CMS_SYNC_URL || 'https://prizefordice.com'
    )
      .trim()
      .replace(/\/+$/, '');
    const selfAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    const safeRemoteKey = normalizeSafeMediaObjectKey(rel);
    if (remoteBase && safeRemoteKey) {
      const missUntil = uploadProxyMissCache.get(safeRemoteKey);
      if (missUntil && missUntil > Date.now()) {
        if (!res.headersSent && !res.writableEnded) {
          res.status(404).type('text/plain; charset=utf-8').send('Not Found');
        }
        return;
      }
      if (missUntil) uploadProxyMissCache.delete(safeRemoteKey);

      try {
        const parsed = new URL(remoteBase);
        const parsedSelf = selfAppUrl ? new URL(selfAppUrl) : null;
        const isSelf =
          isBlockedOutboundHost(parsed.hostname) ||
          (parsedSelf && parsed.origin === parsedSelf.origin);
        if (!isSelf && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
          let job = uploadProxyInFlight.get(safeRemoteKey);
          if (!job) {
            const remoteUrl = `${parsed.origin}/uploads/${safeRemoteKey
              .split('/')
              .map((seg) => encodeURIComponent(seg))
              .join('/')}`;
            job = (async () => {
              try {
                const upstream = await fetch(remoteUrl, {
                  redirect: 'error',
                  signal: AbortSignal.timeout(8000),
                });
                const ct = (upstream.headers.get('content-type') || '').toLowerCase();
                if (
                  !upstream.ok ||
                  (!ct.startsWith('image/') && !ct.startsWith('video/') && !ct.startsWith('audio/'))
                ) {
                  await upstream.body?.cancel().catch(() => {});
                  return null;
                }
                const buf = await readResponseBytesWithLimit(upstream, MEDIA_MAX_BYTES);
                if (!buf) return null;
                const publicTarget = path.resolve(uploadsDir, safeRemoteKey);
                const dataTarget = path.resolve(dataUploadsDir, safeRemoteKey);
                if (
                  publicTarget.startsWith(uploadsDir + path.sep) &&
                  dataTarget.startsWith(dataUploadsDir + path.sep)
                ) {
                  await fs.mkdir(path.dirname(publicTarget), { recursive: true });
                  await fs.mkdir(path.dirname(dataTarget), { recursive: true });
                  await Promise.all([
                    fs.writeFile(publicTarget, buf).catch(() => {}),
                    fs.writeFile(dataTarget, buf).catch(() => {}),
                  ]);
                }
                return { buf, contentType: ct };
              } catch {
                return null;
              }
            })().finally(() => {
              uploadProxyInFlight.delete(safeRemoteKey);
            });
            if (uploadProxyInFlight.size < 200) {
              uploadProxyInFlight.set(safeRemoteKey, job);
            }
          }
          const fetched = await job;
          if (fetched) {
            safeSetHeader(res, 'Content-Type', fetched.contentType);
            safeSetHeader(res, 'Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
            res.status(200).send(fetched.buf);
            return;
          }
          if (uploadProxyMissCache.size >= 2000) {
            const oldestKey = uploadProxyMissCache.keys().next().value;
            if (oldestKey) uploadProxyMissCache.delete(oldestKey);
          }
          uploadProxyMissCache.set(safeRemoteKey, Date.now() + UPLOAD_PROXY_MISS_TTL_MS);
        }
      } catch {
        // Fall through to 404 when peer does not have this media file
      }
    }

    if (!res.headersSent && !res.writableEnded) {
      res.status(404).type('text/plain; charset=utf-8').send('Not Found');
    }
  });

  // On-demand resized WebP cache endpoint with worker concurrency cap + bounded RAM hot cache
  const mediaCacheDir = path.resolve(dataDir, 'media-cache');
  const srcAssetsImagesDir = path.resolve(__dirname, 'src', 'assets', 'images');
  await fs.mkdir(mediaCacheDir, { recursive: true });
  const inFlightMediaOpt = new Map<string, Promise<string | null>>();
  const MEDIA_OPT_BUCKETS = [160, 480, 800, 1280, 1600] as const;
  const MAX_MEDIA_OPT_WORKERS = 1;
  let activeMediaOptWorkers = 0;
  const mediaOptWaitQueue: Array<() => void> = [];
  const acquireMediaOptSlot = (waitTimeoutMs = 5000): Promise<boolean> => {
    if (activeMediaOptWorkers < MAX_MEDIA_OPT_WORKERS) {
      activeMediaOptWorkers += 1;
      return Promise.resolve(true);
    }
    if (mediaOptWaitQueue.length >= 24) {
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      let settled = false;
      const grant = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        activeMediaOptWorkers += 1;
        resolve(true);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = mediaOptWaitQueue.indexOf(grant);
        if (idx >= 0) mediaOptWaitQueue.splice(idx, 1);
        resolve(false);
      }, waitTimeoutMs);
      mediaOptWaitQueue.push(grant);
    });
  };
  const releaseMediaOptSlot = () => {
    activeMediaOptWorkers = Math.max(0, activeMediaOptWorkers - 1);
    const next = mediaOptWaitQueue.shift();
    if (next) next();
  };

  const MEDIA_OPT_RAM_MAX_BYTES = 96 * 1024 * 1024;
  const MEDIA_OPT_RAM_MAX_ENTRY_BYTES = 1024 * 1024;
  let mediaOptRamBytes = 0;
  const mediaOptRamCache = new Map<string, { buf: Buffer; etag: string }>();
  const setMediaOptRamCache = (key: string, buf: Buffer, etag: string) => {
    if (buf.length > MEDIA_OPT_RAM_MAX_ENTRY_BYTES) return;
    const existing = mediaOptRamCache.get(key);
    if (existing) {
      mediaOptRamBytes -= existing.buf.length;
      mediaOptRamCache.delete(key);
    }
    while (mediaOptRamBytes + buf.length > MEDIA_OPT_RAM_MAX_BYTES && mediaOptRamCache.size > 0) {
      const oldestKey = mediaOptRamCache.keys().next().value;
      if (!oldestKey) break;
      const oldestVal = mediaOptRamCache.get(oldestKey);
      mediaOptRamCache.delete(oldestKey);
      if (oldestVal) mediaOptRamBytes -= oldestVal.buf.length;
    }
    mediaOptRamCache.set(key, { buf, etag });
    mediaOptRamBytes += buf.length;
  };

  const snapMediaWidth = (rawW: unknown): number => {
    const n = Number(rawW) || 800;
    for (const b of MEDIA_OPT_BUCKETS) {
      if (n <= b) return b;
    }
    return 1600;
  };

  const ensureMediaOptCache = async (
    cleanSrc: string,
    sourcePath: string,
    bucketW: number,
    targetFormat: 'avif' | 'webp' = 'webp'
  ): Promise<{
    cacheKey: string;
    cacheFile: string;
    etag: string;
    contentType: 'image/avif' | 'image/webp';
  } | null> => {
    const stat = await fs.stat(sourcePath);
    let actualFormat: 'avif' | 'webp' = targetFormat;
    const makeCacheKey = (fmt: 'avif' | 'webp') =>
      crypto
        .createHash('sha1')
        .update(`${cleanSrc}:${Math.round(stat.mtimeMs)}:${bucketW}:${fmt}`)
        .digest('hex');

    let cacheKey = makeCacheKey(actualFormat);
    let cacheFile = path.resolve(mediaCacheDir, `${cacheKey}.${actualFormat}`);
    let etag = `"opt-${cacheKey}"`;

    if (!existsSync(cacheFile)) {
      let job = inFlightMediaOpt.get(cacheKey);
      if (!job) {
        job = (async () => {
          const acquired = await acquireMediaOptSlot(5000);
          if (!acquired) return null;
          const tmpFile = `${cacheFile}.${process.pid}.${Date.now()}.tmp.${actualFormat}`;
          try {
            if (!existsSync(cacheFile)) {
              const sharpFn = await getSharpFactory();
              let convertedWithSharp = false;
              if (sharpFn) {
                try {
                  const pipeline = sharpFn(sourcePath)
                    .rotate()
                    .resize({ width: bucketW, withoutEnlargement: true });
                  if (actualFormat === 'avif') {
                    await withTimeout(
                      pipeline.avif({ quality: 55, effort: 2 }).toFile(tmpFile),
                      10000,
                      'Sharp AVIF optimization timeout'
                    );
                  } else {
                    await withTimeout(
                      pipeline.webp({ quality: 80, effort: 2 }).toFile(tmpFile),
                      8000,
                      'Sharp optimization timeout'
                    );
                  }
                  convertedWithSharp = true;
                } catch {
                  convertedWithSharp = false;
                  await fs.unlink(tmpFile).catch(() => {});
                }
              }
              if (!convertedWithSharp) {
                if (actualFormat === 'avif') {
                  return null;
                }
                await execFileAsync(
                  'convert',
                  [
                    sourcePath,
                    '-auto-orient',
                    '-resize',
                    `${bucketW}x>`,
                    '-strip',
                    '-quality',
                    '82',
                    '-define',
                    'webp:method=3',
                    tmpFile,
                  ],
                  { timeout: 8000 }
                );
              }
              await fs.rename(tmpFile, cacheFile);
            }
            return cacheFile;
          } catch {
            await fs.unlink(tmpFile).catch(() => {});
            return null;
          } finally {
            releaseMediaOptSlot();
            inFlightMediaOpt.delete(cacheKey);
          }
        })();
        inFlightMediaOpt.set(cacheKey, job);
      }
      const produced = await job;
      if (!produced && actualFormat === 'avif') {
        return ensureMediaOptCache(cleanSrc, sourcePath, bucketW, 'webp');
      }
    }

    if (!existsSync(cacheFile)) {
      if (actualFormat === 'avif') {
        return ensureMediaOptCache(cleanSrc, sourcePath, bucketW, 'webp');
      }
      return null;
    }

    return {
      cacheKey,
      cacheFile,
      etag,
      contentType: actualFormat === 'avif' ? 'image/avif' : 'image/webp',
    };
  };

  // Pre-warm the unified brand logo into disk + RAM cache immediately for instant sub-millisecond delivery
  const warmCoreMediaOptCache = async () => {
    const unifiedFile = 'PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';
    const cleanSrc = `/assets/aistudio/${unifiedFile}`;
    const absPath = path.resolve(aistudioAssetsDir, unifiedFile);
    if (!absPath.startsWith(aistudioAssetsDir + path.sep) || !existsSync(absPath)) return;
    const sharpAvailable = await getSharpFactory();
    if (!sharpAvailable) return;
    for (const fmt of ['webp', 'avif'] as const) {
      try {
        const resCache = await ensureMediaOptCache(cleanSrc, absPath, 800, fmt);
        if (resCache && mediaOptRamBytes < MEDIA_OPT_RAM_MAX_BYTES * 0.45) {
          const buf = await fs.readFile(resCache.cacheFile).catch(() => null);
          if (buf) setMediaOptRamCache(resCache.cacheKey, buf, resCache.etag);
        }
      } catch {
        // Ignore non-critical warm-up failures
      }
    }
  };
  setTimeout(() => {
    void warmCoreMediaOptCache();
  }, 100).unref();

  app.get('/backend/media/opt', async (req: Request, res: Response) => {
    const rawSrc = typeof req.query.src === 'string' ? req.query.src.trim() : '';
    if (!rawSrc || rawSrc.includes('..') || rawSrc.includes('\0')) {
      res.status(400).send('Invalid media path');
      return;
    }
    const cleanSrc = rawSrc.split('?')[0].split('#')[0];
    const bucketW = snapMediaWidth(req.query.w);
    const acceptHeader = String(req.headers.accept || '').toLowerCase();
    const rawFmt = typeof req.query.fmt === 'string' ? req.query.fmt.trim().toLowerCase() : '';
    const targetFormat: 'avif' | 'webp' =
      rawFmt === 'webp'
        ? 'webp'
        : rawFmt === 'avif' || acceptHeader.includes('image/avif')
          ? 'avif'
          : 'webp';

    let candidatePaths: string[] = [];
    let localUploadKey: string | null = null;
    if (cleanSrc.startsWith('/assets/aistudio/')) {
      const rel = cleanSrc.slice('/assets/aistudio/'.length);
      const resolved = path.resolve(aistudioAssetsDir, rel);
      if (resolved.startsWith(aistudioAssetsDir + path.sep)) candidatePaths = [resolved];
    } else if (cleanSrc.startsWith('/uploads/')) {
      const rel = cleanSrc.slice('/uploads/'.length);
      localUploadKey = normalizeSafeMediaObjectKey(rel);
      const r1 = path.resolve(uploadsDir, rel);
      const r2 = path.resolve(dataUploadsDir, rel);
      if (r1.startsWith(uploadsDir + path.sep)) candidatePaths.push(r1);
      if (r2.startsWith(dataUploadsDir + path.sep)) candidatePaths.push(r2);
    } else if (cleanSrc.startsWith('/src/assets/images/')) {
      const rel = cleanSrc.slice('/src/assets/images/'.length);
      const resolved = path.resolve(srcAssetsImagesDir, rel);
      if (resolved.startsWith(srcAssetsImagesDir + path.sep)) candidatePaths = [resolved];
    } else {
      localUploadKey = extractLocalUploadKeyFromUrl(cleanSrc);
      if (localUploadKey) {
        const r1 = path.resolve(uploadsDir, localUploadKey);
        const r2 = path.resolve(dataUploadsDir, localUploadKey);
        if (r1.startsWith(uploadsDir + path.sep)) candidatePaths.push(r1);
        if (r2.startsWith(dataUploadsDir + path.sep)) candidatePaths.push(r2);
      }
    }

    let sourcePath = candidatePaths.find((p) => existsSync(p));
    if (!sourcePath && localUploadKey) {
      for (const rule of ORPHAN_UPLOAD_FALLBACK_ASSETS) {
        if (rule.match.test(localUploadKey)) {
          const assetPath = path.resolve(aistudioAssetsDir, rule.target);
          if (assetPath.startsWith(aistudioAssetsDir + path.sep) && existsSync(assetPath)) {
            sourcePath = assetPath;
            break;
          }
        }
      }
    }
    if (
      !sourcePath &&
      (cleanSrc.startsWith('/src/assets/images/') ||
        (cleanSrc.startsWith('/assets/aistudio/') && !/\.(mp4|webm|mov|m4v|mp3|wav|ogg)$/i.test(cleanSrc)))
    ) {
      const unifiedAssetPath = path.resolve(
        aistudioAssetsDir,
        'PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png'
      );
      if (unifiedAssetPath.startsWith(aistudioAssetsDir + path.sep) && existsSync(unifiedAssetPath)) {
        sourcePath = unifiedAssetPath;
      }
    }
    if (!sourcePath) {
      res.status(404).send('Not Found');
      return;
    }

    const ext = path.extname(sourcePath).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp', '.avif'].includes(ext)) {
      safeSetHeader(res, 'Cache-Control', 'public, max-age=2592000, stale-while-revalidate=604800');
      res.sendFile(sourcePath);
      return;
    }

    try {
      const optEntry = await ensureMediaOptCache(cleanSrc, sourcePath, bucketW, targetFormat);
      if (optEntry) {
        const { cacheKey, cacheFile, etag, contentType } = optEntry;
        safeSetHeader(res, 'Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        safeSetHeader(res, 'Vary', 'Accept, Accept-Encoding');
        safeSetHeader(res, 'ETag', etag);

        if (
          matchesIfNoneMatch(
            typeof req.headers['if-none-match'] === 'string'
              ? req.headers['if-none-match']
              : undefined,
            etag
          )
        ) {
          res.status(304).end();
          return;
        }

        const ramHit = mediaOptRamCache.get(cacheKey);
        if (ramHit) {
          mediaOptRamCache.delete(cacheKey);
          mediaOptRamCache.set(cacheKey, ramHit);
          res.type(contentType).send(ramHit.buf);
          return;
        }

        const fileStat = await fs.stat(cacheFile).catch(() => null);
        if (fileStat && fileStat.size <= MEDIA_OPT_RAM_MAX_ENTRY_BYTES) {
          const buf = await fs.readFile(cacheFile).catch(() => null);
          if (buf) {
            setMediaOptRamCache(cacheKey, buf, etag);
            res.type(contentType).send(buf);
            return;
          }
        }
        res.type(contentType);
        res.sendFile(cacheFile);
        return;
      }
    } catch {
      // Fallback to direct source file below
    }

    safeSetHeader(res, 'Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    res.sendFile(sourcePath);
  });

  // Auto-trimmed brand logo endpoint: removes excessive transparent margins around
  // local assets and allow-listed PocketBase logo URLs so all logos share balanced optical proportions.
  const trimmedLogoInFlight = new Map<string, Promise<string | null>>();
  const logoOptMissCache = new Map<string, number>();
  const LOGO_OPT_MISS_TTL_MS = 5 * 60_000;
  const LOGO_OPT_MISS_MAX_ENTRIES = 500;
  const markLogoOptMiss = (key: string) => {
    logoOptMissCache.set(key, Date.now() + LOGO_OPT_MISS_TTL_MS);
    if (logoOptMissCache.size > LOGO_OPT_MISS_MAX_ENTRIES) {
      const oldest = logoOptMissCache.keys().next().value;
      if (oldest) logoOptMissCache.delete(oldest);
    }
  };
  const getAllowedLogoOrigins = (): Set<string> => {
    const origins = new Set<string>([
      'https://prizefordice.com',
      'https://www.prizefordice.com',
    ]);
    try {
      const pbCfg = getPocketBaseConfigSummary();
      if (pbCfg.baseUrl) {
        origins.add(new URL(pbCfg.baseUrl).origin);
      }
    } catch {
      // Ignore malformed configured URL
    }
    return origins;
  };

  app.get('/backend/media/logo', async (req: Request, res: Response) => {
    const rawSrc = typeof req.query.src === 'string' ? req.query.src.trim() : '';
    if (!rawSrc || rawSrc.includes('..') || rawSrc.includes('\0')) {
      res.status(400).send('Invalid logo path');
      return;
    }
    const cleanSrc = rawSrc.split('#')[0];
    const cleanPathNoQuery = cleanSrc.split('?')[0];
    const bucketW = snapMediaWidth(req.query.w);

    let localPath: string | null = null;
    let remoteUrl: string | null = null;

    if (cleanPathNoQuery.startsWith('/assets/aistudio/')) {
      const rel = cleanPathNoQuery.slice('/assets/aistudio/'.length);
      const resolved = path.resolve(aistudioAssetsDir, rel);
      if (resolved.startsWith(aistudioAssetsDir + path.sep) && existsSync(resolved)) {
        localPath = resolved;
      }
    } else if (cleanPathNoQuery.startsWith('/uploads/')) {
      const rel = cleanPathNoQuery.slice('/uploads/'.length);
      const r1 = path.resolve(uploadsDir, rel);
      const r2 = path.resolve(dataUploadsDir, rel);
      if (r1.startsWith(uploadsDir + path.sep) && existsSync(r1)) localPath = r1;
      else if (r2.startsWith(dataUploadsDir + path.sep) && existsSync(r2)) localPath = r2;
    } else if (cleanSrc.startsWith('https://')) {
      try {
        const parsed = new URL(cleanSrc);
        if (
          parsed.protocol === 'https:' &&
          getAllowedLogoOrigins().has(parsed.origin) &&
          parsed.pathname.startsWith('/api/files/')
        ) {
          remoteUrl = parsed.toString();
        }
      } catch {
        // Reject invalid URLs
      }
    }

    if (!localPath && !remoteUrl) {
      res.status(404).send('Logo Not Found');
      return;
    }

    let versionStamp = 'remote';
    if (localPath) {
      const st = await fs.stat(localPath).catch(() => null);
      if (!st || !st.isFile()) {
        res.status(404).send('Logo Not Found');
        return;
      }
      versionStamp = String(Math.round(st.mtimeMs));
    } else {
      versionStamp = `r-${Math.floor(Date.now() / (6 * 60 * 60 * 1000))}`;
    }

    const cacheKey = crypto
      .createHash('sha1')
      .update(`logo-trim-v1:${localPath ? cleanPathNoQuery : remoteUrl}:${versionStamp}:${bucketW}`)
      .digest('hex');
    const cacheFile = path.resolve(mediaCacheDir, `logo-${cacheKey}.webp`);
    const etag = `"logo-${cacheKey}"`;

    if (
      matchesIfNoneMatch(
        typeof req.headers['if-none-match'] === 'string'
          ? req.headers['if-none-match']
          : undefined,
        etag
      )
    ) {
      safeSetHeader(res, 'ETag', etag);
      res.status(304).end();
      return;
    }

    const ramHit = mediaOptRamCache.get(cacheKey);
    if (ramHit) {
      mediaOptRamCache.delete(cacheKey);
      mediaOptRamCache.set(cacheKey, ramHit);
      safeSetHeader(res, 'Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      safeSetHeader(res, 'ETag', etag);
      res.type('image/webp').send(ramHit.buf);
      return;
    }

    const cachedMissUntil = logoOptMissCache.get(cacheKey);
    if (cachedMissUntil && cachedMissUntil > Date.now()) {
      res.status(404).send('Logo Optimization Failed');
      return;
    }
    if (cachedMissUntil) {
      logoOptMissCache.delete(cacheKey);
    }

    const cacheFileExistsInitially = await fs.access(cacheFile).then(() => true, () => false);
    if (!cacheFileExistsInitially) {
      let job = trimmedLogoInFlight.get(cacheKey);
      if (!job) {
        job = (async () => {
          const acquired = await acquireMediaOptSlot(5000);
          if (!acquired) return null;
          const tmpFile = `${cacheFile}.${process.pid}.${Date.now()}.tmp.webp`;
          try {
            const sharpFn = await getSharpFactory();
            if (!sharpFn) return null;
            let rawBuf: Buffer;
            if (localPath) {
              rawBuf = await fs.readFile(localPath);
            } else if (remoteUrl) {
              const controller = new AbortController();
              const timer = setTimeout(() => controller.abort(), 8000);
              try {
                const upstream = await fetch(remoteUrl, {
                  signal: controller.signal,
                  redirect: 'error',
                });
                if (!upstream.ok) {
                  await upstream.body?.cancel().catch(() => {});
                  return null;
                }
                const ct = String(upstream.headers.get('content-type') || '').toLowerCase();
                if (!ct.startsWith('image/')) {
                  await upstream.body?.cancel().catch(() => {});
                  return null;
                }
                const bounded = await readResponseBytesWithLimit(upstream, 8 * 1024 * 1024);
                if (!bounded) return null;
                rawBuf = bounded;
              } finally {
                clearTimeout(timer);
              }
            } else {
              return null;
            }

            const sharpAny = sharpFn as unknown as (input: Buffer) => {
              rotate: () => any;
              ensureAlpha: () => any;
              extend: (opts: any) => any;
            };
            const { data: trimmedBuf, info } = (await withTimeout(
              sharpAny(rawBuf)
                .rotate()
                .ensureAlpha()
                .trim({ threshold: 10 })
                .toBuffer({ resolveWithObject: true }),
              8000,
              'Sharp logo trim timeout'
            )) as { data: Buffer; info: { width: number; height: number } };
            const padX = Math.max(8, Math.round(info.width * 0.03));
            const padY = Math.max(8, Math.round(info.height * 0.055));
            await withTimeout(
              sharpAny(trimmedBuf)
                .extend({
                  top: padY,
                  bottom: padY,
                  left: padX,
                  right: padX,
                  background: { r: 0, g: 0, b: 0, alpha: 0 },
                })
                .resize({ width: bucketW, withoutEnlargement: true })
                .webp({ quality: 90, alphaQuality: 100, effort: 2 })
                .toFile(tmpFile),
              8000,
              'Sharp logo encode timeout'
            );
            await fs.rename(tmpFile, cacheFile);
            return cacheFile;
          } catch {
            await fs.unlink(tmpFile).catch(() => {});
            return null;
          } finally {
            releaseMediaOptSlot();
            trimmedLogoInFlight.delete(cacheKey);
          }
        })();
        trimmedLogoInFlight.set(cacheKey, job);
      }
      await job;
    }

    const cacheFileReady =
      cacheFileExistsInitially || (await fs.access(cacheFile).then(() => true, () => false));
    if (!cacheFileReady) {
      markLogoOptMiss(cacheKey);
      res.status(404).send('Logo Optimization Failed');
      return;
    }

    safeSetHeader(res, 'Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    safeSetHeader(res, 'ETag', etag);
    const fileStat = await fs.stat(cacheFile).catch(() => null);
    if (fileStat && fileStat.size <= MEDIA_OPT_RAM_MAX_ENTRY_BYTES) {
      const buf = await fs.readFile(cacheFile).catch(() => null);
      if (buf) {
        setMediaOptRamCache(cacheKey, buf, etag);
        res.type('image/webp').send(buf);
        return;
      }
    }
    res.type('image/webp').sendFile(cacheFile);
  });


  // Server health check for Express backend monitors (preserves existing JSON contract)
  app.get('/backend/health', (_req: Request, res: Response) => {
    const pbCfg = getPocketBaseConfigSummary();
    const mysqlCfg = getMysqlConfig();
    safeSetHeader(res, 'Cache-Control', 'no-store');
    res.json({
      ok: true,
      timestamp: Date.now(),
      uptimeSec: Math.round(process.uptime()),
      pocketbaseConfigured: pbCfg.configured,
      pocketbaseBaseUrl: pbCfg.baseUrl,
      cloudSyncConfigured: pbCfg.configured,
      mysqlEnabled: mysqlCfg.flags.enabled,
      mysqlConfigured: mysqlCfg.configured,
      relayConfigured: Boolean(
        (process.env.REMOTE_CMS_SYNC_URL || '').trim() && (process.env.CMS_SYNC_SECRET || '').trim()
      ),
    });
  });

  // Zero-I/O liveness probe (for Hostinger / container restarts / uptime monitors)
  app.get('/backend/health/live', (_req: Request, res: Response) => {
    safeSetHeader(res, 'Cache-Control', 'no-store');
    res.status(200).json({ ok: true, status: 'alive', uptimeSec: Math.round(process.uptime()) });
  });

  // Dependency readiness probe (never exposes credentials, hosts, or internal paths)
  app.get('/backend/health/ready', async (_req: Request, res: Response) => {
    const pbCfg = getPocketBaseConfigSummary();
    const cmsReady = existsSync(cmsStateFile) || existsSync(dataDir);
    const mysqlSummary = await probeMysqlHealth({ runPing: getMysqlConfig().flags.enabled });
    const mysqlHealthyOrOptional =
      !mysqlSummary.enabled || !mysqlSummary.configured || mysqlSummary.status === 'connected';
    const ready = cmsReady;
    safeSetHeader(res, 'Cache-Control', 'no-store');
    res.status(ready ? 200 : 503).json({
      ok: ready,
      status: ready && mysqlHealthyOrOptional ? 'ready' : ready ? 'degraded' : 'not_ready',
      checkedAt: new Date().toISOString(),
      dependencies: {
        primaryStore: cmsReady ? 'ready' : 'unavailable',
        pocketbaseConfigured: pbCfg.configured,
        mysql: mysqlSummary.status,
      },
    });
  });

  // Public lightweight CMS version check (RAM-cached + stampede-protected for concurrent visitor spikes)
  app.get('/backend/cms/version', async (req: Request, res: Response) => {
    try {
      const now = Date.now();
      if (!cmsVersionResponseCache || now - cmsVersionResponseCache.builtAt > CLOUD_CACHE_TTL_MS) {
        if (!inFlightCmsVersionBuild) {
          inFlightCmsVersionBuild = (async () => {
            const state = await readCmsStateFile(cmsStateFile);
            const built = await buildSerializedPayload({
              ok: true,
              _updatedAt: state._updatedAt ?? 0,
              _meta: state._meta ?? {},
            });
            cmsVersionResponseCache = built;
            return built;
          })().finally(() => {
            inFlightCmsVersionBuild = null;
          });
        }
        cmsVersionResponseCache = await inFlightCmsVersionBuild;
      }
      safeSetHeader(res, 'Cache-Control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=30');
      sendCachedBufferResponse(req, res, cmsVersionResponseCache);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'VERSION_CHECK_FAILED' });
    }
  });

  // Real-time Server-Sent Events stream with global + per-IP caps and backpressure drop
  app.get('/backend/cms/stream', (req: Request, res: Response) => {
    if (cmsSseClients.size >= MAX_SSE_CLIENTS) {
      res.status(503).json({ error: 'STREAM_CAPACITY_REACHED' });
      return;
    }
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    let ipBucket = cmsSseClientsByIp.get(clientIp);
    if (ipBucket && ipBucket.size >= MAX_CMS_SSE_CLIENTS_PER_IP) {
      res.status(429).json({ error: 'TOO_MANY_STREAMS_FROM_IP' });
      return;
    }
    if (!ipBucket) {
      ipBucket = new Set<Response>();
      cmsSseClientsByIp.set(clientIp, ipBucket);
    }

    req.socket?.setTimeout(0);
    req.socket?.setNoDelay(true);
    safeSetHeader(res, 'Content-Type', 'text/event-stream');
    safeSetHeader(res, 'Cache-Control', 'no-cache, no-transform');
    safeSetHeader(res, 'Connection', 'keep-alive');
    safeSetHeader(res, 'X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    cmsSseClients.add(res);
    ipBucket.add(res);
    try {
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: Date.now() })}\n\n`);
    } catch {
      removeCmsSseClient(res, clientIp);
      return;
    }

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearInterval(heartbeat);
      removeCmsSseClient(res, clientIp);
    };

    const heartbeat = setInterval(() => {
      try {
        if (res.writableEnded || res.destroyed || res.writableLength > SSE_MAX_BUFFERED_BYTES) {
          cleanup();
          if (!res.destroyed) res.destroy();
          return;
        }
        res.write(': ping\n\n');
      } catch {
        cleanup();
      }
    }, 25_000);

    req.on('close', cleanup);
    req.on('aborted', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
  });

  // Bidirectional Cross-Platform Sync Relay endpoint (Google AI Studio <-> Render <-> Hostinger)
  app.post('/backend/cms/relay', async (req: Request, res: Response) => {
    try {
      const configuredSecret = (process.env.CMS_SYNC_SECRET || '').trim();
      if (!configuredSecret) {
        res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
        return;
      }
      const provided = String(req.headers['x-pfd-sync-secret'] || '').trim();
      const expectedBuf = Buffer.from(configuredSecret, 'utf8');
      const providedBuf = Buffer.from(provided, 'utf8');
      const isSecretValid =
        expectedBuf.length > 0 &&
        providedBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, providedBuf);
      if (!isSecretValid) {
        res.status(403).json({ error: 'FORBIDDEN_RELAY' });
        return;
      }

      const incoming = req.body as Record<string, unknown>;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        res.status(400).json({ error: 'INVALID_RELAY_PAYLOAD' });
        return;
      }

      const updatedCount = await withFileLock(cmsStateFile, async () => {
        const current = await readCmsStateFile(cmsStateFile, { bypassCache: true });
        const currentMeta =
          current._meta && typeof current._meta === 'object' && !Array.isArray(current._meta)
            ? { ...(current._meta as Record<string, number>) }
            : {};
        const incomingMeta =
          incoming._meta && typeof incoming._meta === 'object' && !Array.isArray(incoming._meta)
            ? (incoming._meta as Record<string, number>)
            : {};

        const nextState: Record<string, unknown> = { ...current };
        let count = 0;

        for (const key of ALLOWED_CMS_KEYS) {
          if (!(key in incoming)) continue;
          const inTs = typeof incomingMeta[key] === 'number' ? incomingMeta[key] : Number(incoming._updatedAt || 0);
          const curTs = typeof currentMeta[key] === 'number' ? currentMeta[key] : 0;
          if (inTs >= curTs) {
            nextState[key] = incoming[key];
            currentMeta[key] = inTs || Date.now();
            count += 1;
          }
        }

        if (count > 0) {
          nextState._meta = currentMeta;
          nextState._updatedAt = Math.max(
            Number(incoming._updatedAt || 0),
            Number(current._updatedAt || 0),
            Date.now()
          );
          await writeJsonAtomic(cmsStateFile, nextState, { skipRelay: true });
          if (Array.isArray(nextState.fanGalleryItems)) {
            await writeJsonAtomic(fanGalleryBackupFile, nextState.fanGalleryItems, { skipRelay: true });
          }
        }
        return count;
      });

      res.json({ ok: true, updatedCount });
    } catch {
      res.status(500).json({ error: 'RELAY_FAILED' });
    }
  });

  // Protected peer media relay endpoint (receives uploaded images from peer server)
  app.post(
    '/backend/cms/relay-media',
    express.raw({
      type: [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/gif',
        'image/avif',
        'image/svg+xml',
        'application/octet-stream',
      ],
      limit: '10mb',
    }),
    async (req: Request, res: Response) => {
      try {
        const configuredSecret = (process.env.CMS_SYNC_SECRET || '').trim();
        if (!configuredSecret) {
          res.status(503).json({ error: 'RELAY_NOT_CONFIGURED' });
          return;
        }
        const provided = String(req.headers['x-pfd-sync-secret'] || '').trim();
        const expectedBuf = Buffer.from(configuredSecret, 'utf8');
        const providedBuf = Buffer.from(provided, 'utf8');
        const isSecretValid =
          expectedBuf.length > 0 &&
          providedBuf.length === expectedBuf.length &&
          crypto.timingSafeEqual(expectedBuf, providedBuf);
        if (!isSecretValid) {
          res.status(403).json({ error: 'FORBIDDEN_RELAY' });
          return;
        }

        const rawKey = typeof req.headers['x-pfd-media-key'] === 'string'
          ? decodeURIComponent(req.headers['x-pfd-media-key'])
          : '';
        const safeKey = normalizeSafeMediaObjectKey(rawKey);
        if (!safeKey || !Buffer.isBuffer(req.body) || req.body.length === 0 || req.body.length > MEDIA_MAX_BYTES) {
          res.status(400).json({ error: 'INVALID_RELAY_MEDIA' });
          return;
        }

        const rawMime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const ext = ALLOWED_UPLOAD_MIME_EXT[rawMime];
        if (!ext) {
          res.status(400).json({ error: 'UNSUPPORTED_MEDIA_TYPE' });
          return;
        }

        const publicTarget = path.resolve(uploadsDir, safeKey);
        const dataTarget = path.resolve(dataUploadsDir, safeKey);
        if (!publicTarget.startsWith(uploadsDir + path.sep) || !dataTarget.startsWith(dataUploadsDir + path.sep)) {
          res.status(400).json({ error: 'INVALID_MEDIA_PATH' });
          return;
        }
        await fs.mkdir(path.dirname(publicTarget), { recursive: true });
        await fs.mkdir(path.dirname(dataTarget), { recursive: true });
        await Promise.all([
          fs.writeFile(publicTarget, req.body),
          fs.writeFile(dataTarget, req.body),
        ]);
        res.json({ ok: true, objectKey: safeKey, url: `/uploads/${safeKey}` });
      } catch {
        res.status(500).json({ error: 'MEDIA_RELAY_FAILED' });
      }
    }
  );

  // Public CMS read endpoint with pre-serialized Brotli/Gzip RAM cache, ETag, lite mode & stampede protection
  const buildCmsPayload = async (options: {
    bypassCache: boolean;
    lite: boolean;
  }): Promise<SerializedPayloadCache> => {
    const [state, backupFanItems, commentsMap] = await Promise.all([
      readCmsStateFile(cmsStateFile, { bypassCache: options.bypassCache }),
      readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: options.bypassCache }),
      readGalleryCommentsMap({ bypassCache: options.bypassCache }),
    ]);
    const combinedFan = mergeFanGalleryArrays(state.fanGalleryItems, backupFanItems);
    const enrichedFan = enrichGalleryItemsWithMetrics(combinedFan, state, commentsMap);
    if (options.lite) {
      const liteState: Record<string, unknown> = { ...state, fanGalleryItems: enrichedFan };
      delete liteState.cmsTranslations;
      return buildSerializedPayload(liteState);
    }
    state.fanGalleryItems = enrichedFan;
    return buildSerializedPayload(state);
  };

  const isPrivilegedFreshRequest = async (req: Request): Promise<boolean> => {
    const configuredSecret = (process.env.CMS_SYNC_SECRET || '').trim();
    const providedSecret = String(req.headers['x-pfd-sync-secret'] || '').trim();
    if (configuredSecret && providedSecret) {
      const expectedBuf = Buffer.from(configuredSecret, 'utf8');
      const providedBuf = Buffer.from(providedSecret, 'utf8');
      if (
        expectedBuf.length === providedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        return true;
      }
    }
    const authHeader = String(req.headers.authorization || '');
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (token) {
        const verified = await verifyAdminBearerToken(token, fanMembersFile);
        if (verified.ok) return true;
      }
    }
    return false;
  };

  app.get('/backend/cms/translations', async (req: Request, res: Response) => {
    try {
      const requestedFresh = req.query.fresh === '1';
      const bypassCache = requestedFresh && (await isPrivilegedFreshRequest(req));
      if (
        !bypassCache &&
        cmsTranslationsResponseCache &&
        Date.now() - cmsTranslationsResponseCache.builtAt < CLOUD_CACHE_TTL_MS
      ) {
        safeSetHeader(res, 'Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=60');
        sendCachedBufferResponse(req, res, cmsTranslationsResponseCache);
        return;
      }

      const buildTranslations = async (): Promise<SerializedPayloadCache> => {
        const state = await readCmsStateFile(cmsStateFile, { bypassCache });
        return buildSerializedPayload({
          ok: true,
          _updatedAt: state._updatedAt ?? 0,
          _meta: state._meta ?? {},
          cmsTranslations:
            state.cmsTranslations && typeof state.cmsTranslations === 'object'
              ? state.cmsTranslations
              : {},
        });
      };

      let payload: SerializedPayloadCache;
      if (!bypassCache) {
        if (!inFlightCmsTranslationsBuild) {
          inFlightCmsTranslationsBuild = buildTranslations()
            .then((built) => {
              cmsTranslationsResponseCache = built;
              return built;
            })
            .finally(() => {
              inFlightCmsTranslationsBuild = null;
            });
        }
        payload = await inFlightCmsTranslationsBuild;
      } else {
        payload = await buildTranslations();
      }
      safeSetHeader(
        res,
        'Cache-Control',
        bypassCache ? 'no-store' : 'public, max-age=10, s-maxage=30, stale-while-revalidate=60'
      );
      sendCachedBufferResponse(req, res, payload);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'CMS_TRANSLATIONS_FAILED' });
    }
  });

  app.get('/backend/cms', async (req: Request, res: Response) => {
    try {
      const requestedFresh = req.query.fresh === '1';
      const bypassCache = requestedFresh && (await isPrivilegedFreshRequest(req));
      const isLite = req.query.lite === '1';
      if (bypassCache) {
        await pullLatestCmsFromUpstreams({ force: true }).catch(() => {});
      } else if (requestedFresh) {
        // Cooldown-gated background refresh prevents public ?fresh=1 cache-busting floods
        void pullLatestCmsFromUpstreams().catch(() => {});
      }

      if (isLite) {
        if (
          !bypassCache &&
          cmsLiteResponseCache &&
          Date.now() - cmsLiteResponseCache.builtAt < CLOUD_CACHE_TTL_MS
        ) {
          safeSetHeader(res, 'Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=60');
          sendCachedBufferResponse(req, res, cmsLiteResponseCache);
          return;
        }
        let payload: SerializedPayloadCache;
        if (!bypassCache) {
          if (!inFlightCmsLiteBuild) {
            inFlightCmsLiteBuild = buildCmsPayload({ bypassCache: false, lite: true })
              .then((built) => {
                cmsLiteResponseCache = built;
                return built;
              })
              .finally(() => {
                inFlightCmsLiteBuild = null;
              });
          }
          payload = await inFlightCmsLiteBuild;
        } else {
          payload = await buildCmsPayload({ bypassCache: true, lite: true });
        }
        safeSetHeader(
          res,
          'Cache-Control',
          bypassCache ? 'no-store' : 'public, max-age=10, s-maxage=30, stale-while-revalidate=60'
        );
        sendCachedBufferResponse(req, res, payload);
        return;
      }

      if (!bypassCache && cmsResponseCache && Date.now() - cmsResponseCache.builtAt < CLOUD_CACHE_TTL_MS) {
        safeSetHeader(res, 'Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=60');
        sendCachedBufferResponse(req, res, cmsResponseCache);
        return;
      }

      let payload: SerializedPayloadCache;
      if (!bypassCache) {
        if (!inFlightCmsBuild) {
          inFlightCmsBuild = buildCmsPayload({ bypassCache: false, lite: false })
            .then((built) => {
              cmsResponseCache = built;
              return built;
            })
            .finally(() => {
              inFlightCmsBuild = null;
            });
        }
        payload = await inFlightCmsBuild;
      } else {
        payload = await buildCmsPayload({ bypassCache: true, lite: false });
      }
      safeSetHeader(
        res,
        'Cache-Control',
        bypassCache ? 'no-store' : 'public, max-age=10, s-maxage=30, stale-while-revalidate=60'
      );
      sendCachedBufferResponse(req, res, payload);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'CMS_READ_FAILED' });
    }
  });

  // Public Community Gallery read endpoint with Brotli/Gzip RAM cache & stampede protection
  app.get('/backend/gallery/items', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({ ok: true, items: [], disabled: true });
      return;
    }
    try {
      const requestedFresh = req.query.fresh === '1';
      const bypassCache = requestedFresh && (await isPrivilegedFreshRequest(req));
      if (!bypassCache && galleryResponseCache && Date.now() - galleryResponseCache.builtAt < CLOUD_CACHE_TTL_MS) {
        safeSetHeader(res, 'Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=60');
        sendCachedBufferResponse(req, res, galleryResponseCache);
        return;
      }

      const buildPayload = async (): Promise<SerializedPayloadCache> => {
        const [state, backupFanItems, commentsMap] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache }),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache }),
          readGalleryCommentsMap({ bypassCache }),
        ]);
        const mergedItems = mergeFanGalleryArrays(state.fanGalleryItems, backupFanItems);
        const items = enrichGalleryItemsWithMetrics(mergedItems, state, commentsMap);
        return buildSerializedPayload({ ok: true, items });
      };

      let payload: SerializedPayloadCache;
      if (!bypassCache) {
        if (!inFlightGalleryBuild) {
          inFlightGalleryBuild = buildPayload()
            .then((built) => {
              galleryResponseCache = built;
              return built;
            })
            .finally(() => {
              inFlightGalleryBuild = null;
            });
        }
        payload = await inFlightGalleryBuild;
      } else {
        payload = await buildPayload();
      }
      safeSetHeader(
        res,
        'Cache-Control',
        bypassCache ? 'no-store' : 'public, max-age=10, s-maxage=30, stale-while-revalidate=60'
      );
      sendCachedBufferResponse(req, res, payload);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'GALLERY_READ_FAILED', items: [] });
    }
  });

  // Serialized lock + RAM cache preventing concurrent multi-language writes from overwriting each other
  let translationCacheMem: Record<string, Record<string, string>> | null = null;
  let translationCacheWriteQueue: Promise<unknown> = Promise.resolve();
  const getTranslationCacheSnapshot = async (): Promise<Record<string, Record<string, string>>> => {
    if (translationCacheMem) return translationCacheMem;
    const raw = await readCloudBackedJson<Record<string, Record<string, string>>>(
      translationCacheFile,
      {}
    );
    const sanitized: Record<string, Record<string, string>> = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [langKey, entries] of Object.entries(raw)) {
        if (!SUPPORTED_TRANSLATE_LANGS.has(langKey) || !entries || typeof entries !== 'object') continue;
        const cleanLang: Record<string, string> = {};
        for (const [k, v] of Object.entries(entries)) {
          if (typeof v === 'string') {
            const decoded = decodeBasicHtmlEntitiesServer(v).trim();
            if (decoded && !isUntranslatedIdentity(k, decoded, langKey)) {
              cleanLang[k] = decoded;
            }
          }
        }
        sanitized[langKey] = cleanLang;
      }
    }
    translationCacheMem = sanitized;
    return sanitized;
  };

  const persistTranslationCacheDelta = (
    targetLang: string,
    delta: Record<string, string>
  ): void => {
    const entriesDelta = Object.entries(delta);
    if (entriesDelta.length === 0) return;
    translationCacheWriteQueue = translationCacheWriteQueue
      .then(async () => {
        const snapshot = await getTranslationCacheSnapshot();
        const mergedLang: Record<string, string> = {
          ...(snapshot[targetLang] ?? {}),
        };
        for (const [k, v] of entriesDelta) {
          if (typeof v === 'string') {
            const decoded = decodeBasicHtmlEntitiesServer(v).trim();
            if (decoded && !isUntranslatedIdentity(k, decoded, targetLang)) {
              mergedLang[k] = decoded;
            }
          }
        }
        const entries = Object.entries(mergedLang);
        const trimmedLang =
          entries.length > 2500
            ? Object.fromEntries(entries.slice(entries.length - 2500))
            : mergedLang;
        snapshot[targetLang] = trimmedLang;
        await writeJsonAtomic(translationCacheFile, snapshot).catch(() => {});
      })
      .catch(() => {});
  };

  // Fast pre-warmed translation cache lookup per language
  app.get('/backend/translate/cache', async (req: Request, res: Response) => {
    try {
      const targetLang =
        typeof req.query?.lang === 'string' ? req.query.lang.trim().toLowerCase() : '';
      if (!targetLang || targetLang === 'th' || !SUPPORTED_TRANSLATE_LANGS.has(targetLang)) {
        res.status(400).json({ error: 'UNSUPPORTED_LANGUAGE', translations: {} });
        return;
      }
      const snapshot = await getTranslationCacheSnapshot();
      const langMap = snapshot[targetLang] ?? {};
      safeSetHeader(res, 'Cache-Control', 'no-cache');
      res.json({ ok: true, targetLang, translations: langMap });
    } catch {
      res.status(500).json({ error: 'TRANSLATE_CACHE_FAILED', translations: {} });
    }
  });

  // Automatic Multi-Language Translation Endpoint (Instant Phrasebook + Concurrent Context-Aware Gemini + MyMemory + GTX fallback)
  app.post('/backend/translate', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`translate:${clientIp}`, 240, 5 * 60 * 1000)) {
        res.status(429).json({ error: 'RATE_LIMITED', translations: {}, untranslated: [] });
        return;
      }

      const body = req.body as {
        targetLang?: unknown;
        texts?: unknown;
        items?: unknown;
      };
      const targetLang =
        typeof body?.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : '';
      const langName = SUPPORTED_TRANSLATE_LANGS.get(targetLang);
      if (!langName || targetLang === 'th') {
        res.status(400).json({ error: 'UNSUPPORTED_LANGUAGE', translations: {} });
        return;
      }

      const contextMap = new Map<string, string>();
      const rawTexts: string[] = [];

      if (Array.isArray(body?.items)) {
        for (const entry of body.items) {
          if (!entry || typeof entry !== 'object') continue;
          const rawText = (entry as { text?: unknown }).text;
          const rawCtx = (entry as { context?: unknown }).context;
          if (typeof rawText !== 'string') continue;
          const trimmed = rawText.trim();
          if (trimmed.length < 2 || trimmed.length > 1200) continue;
          rawTexts.push(trimmed);
          if (typeof rawCtx === 'string' && rawCtx.trim() && !contextMap.has(trimmed)) {
            contextMap.set(trimmed, rawCtx.trim().slice(0, 64));
          }
        }
      }

      if (Array.isArray(body?.texts)) {
        for (const t of body.texts) {
          if (typeof t !== 'string') continue;
          const trimmed = t.trim();
          if (trimmed.length < 2 || trimmed.length > 1200) continue;
          rawTexts.push(trimmed);
        }
      }

      const uniqueTexts = Array.from(new Set(rawTexts)).slice(0, 80);
      if (uniqueTexts.length === 0) {
        res.json({ ok: true, targetLang, translations: {}, untranslated: [] });
        return;
      }

      const diskCache = await getTranslationCacheSnapshot();
      const langCache = diskCache[targetLang] ?? {};

      const translations: Record<string, string> = {};
      const newEntries: Record<string, string> = {};
      const missing: string[] = [];
      for (const text of uniqueTexts) {
        const instant = lookupUiTranslation(text, targetLang);
        if (instant && !isUntranslatedIdentity(text, instant, targetLang)) {
          translations[text] = instant;
          continue;
        }
        const cached = langCache[text];
        if (typeof cached === 'string' && !isUntranslatedIdentity(text, cached, targetLang)) {
          const sanitizedCached = sanitizeTranslatedBrandTerms(text, cached, targetLang);
          translations[text] = sanitizedCached;
          if (sanitizedCached !== cached) {
            newEntries[text] = sanitizedCached;
          }
          continue;
        }
        const detectedSrc = detectTextSourceLangServer(text);
        if (detectedSrc === targetLang && !hasThaiScriptServer(text)) {
          translations[text] = text;
          continue;
        }
        missing.push(text);
      }

      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      const availableGeminiModels = getAvailableGeminiModels();
      if (missing.length > 0 && apiKey && availableGeminiModels.length > 0) {
        const ai = getGeminiClient(apiKey);
        const GEMINI_BATCH = 30;
        const chunks: string[][] = [];
        for (let offset = 0; offset < missing.length; offset += GEMINI_BATCH) {
          chunks.push(missing.slice(offset, offset + GEMINI_BATCH));
        }

        const translateGeminiChunk = async (chunk: string[]) => {
          const payloadItems = chunk.map((text, index) => {
            const ctx = contextMap.get(text);
            return ctx ? { index, context: ctx, text } : { index, text };
          });
          const payloadPrompt =
            `You are a senior localization translator for PRIZE FOR DICE (official fan hub for Thai T-POP boy group DICE under SONRAY MUSIC).\n` +
            `Translate every string accurately and naturally into ${langName}.\n` +
            `CONTEXT & PLAUSIBILITY RULES:\n` +
            `- Evaluate each item's UI "context" tag and surrounding meaning to pick the most likely, natural, domain-accurate phrasing (avoid awkward word-for-word translation).\n` +
            `- Disambiguate short Thai words by context: e.g. in schedule context "งาน" -> "Event"/"Events"; in fanbase context "บ้าน" -> "Fanbase"/"Fansite"; "รวม" -> "All"/"Directory"; "ทอย" -> "Roll"; "ผลงาน" -> "Works"/"Discography"; "ประกาศ" -> "Announcement"; "ฉบับร่าง" -> "Draft".\n` +
            `- Adapt friendly Thai particles/tone (e.g. ค้าบ, น้า, นะค้าบ, จ้า, เลย) into warm, polite, natural ${langName} without weird literal artifacts.\n` +
            `- Preserve punctuation, line breaks, counts, dates, placeholders, @handles, #hashtags, URLs, emails, and numbers.\n` +
            `STRICT GLOSSARY (keep verbatim or exact standard transliteration):\n` +
            `- Keep untouched: PRIZE FOR DICE, PRIZE, DICE, DICERED, DICEBLUE, SONRAY MUSIC, TADA Entertainment, TADA Labels, DICE.SONRAY, DICETUBE, DOCUMENTARY OF DICE, MIN, ALEX, JAY, APO, JISANG, OBO, CHEESE, MADDOC, OTTO, FRAME.\n` +
            `- "พี่ไพรซ์" -> "P'PRIZE" (or friendly equivalent), "น้องเว็บไพรซ์" -> "Nong Web-PRIZE", "น้องไดซ์" -> "DICE", "ซันเรย์" -> "SONRAY".\n` +
            `Input JSON array:\n${JSON.stringify(payloadItems)}`;

          for (const modelName of getAvailableGeminiModels()) {
            try {
              const response = await withTimeout(
                ai.models.generateContent({
                  model: modelName,
                  contents: [{ role: 'user', parts: [{ text: payloadPrompt }] }],
                  config: {
                    thinkingConfig: {
                      thinkingLevel:
                        modelName === 'gemini-3.1-flash-lite'
                          ? ThinkingLevel.MINIMAL
                          : ThinkingLevel.LOW,
                    },
                    responseMimeType: 'application/json',
                    responseSchema: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          index: { type: Type.INTEGER },
                          translated: { type: Type.STRING },
                        },
                        required: ['index', 'translated'],
                      },
                    },
                  },
                }),
                10_000,
                'Gemini translate timeout'
              );

              const rawJson = (response.text || '[]')
                .trim()
                .replace(/^```(?:json)?\s*/i, '')
                .replace(/\s*```$/i, '');
              const parsed = JSON.parse(rawJson) as Array<{
                index?: number;
                translated?: string;
              }>;
              if (Array.isArray(parsed)) {
                for (const entry of parsed) {
                  if (
                    typeof entry?.index === 'number' &&
                    entry.index >= 0 &&
                    entry.index < chunk.length &&
                    typeof entry.translated === 'string'
                  ) {
                    const orig = chunk[entry.index];
                    const tr = sanitizeTranslatedBrandTerms(
                      orig,
                      decodeBasicHtmlEntitiesServer(entry.translated).trim(),
                      targetLang
                    ).trim();
                    if (tr && !isUntranslatedIdentity(orig, tr, targetLang)) {
                      translations[orig] = tr;
                      newEntries[orig] = tr;
                    }
                  }
                }
              }
              break;
            } catch (err) {
              noteGeminiModelCooldown(modelName, err);
              if (!isGeminiQuotaError(err)) {
                continue;
              }
            }
          }
        };

        // Run up to 2 Gemini chunks in parallel for fast full-page translation
        const GEMINI_CONCURRENCY = 2;
        let chunkCursor = 0;
        const geminiWorker = async () => {
          while (chunkCursor < chunks.length) {
            const idx = chunkCursor;
            chunkCursor += 1;
            await translateGeminiChunk(chunks[idx]);
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(GEMINI_CONCURRENCY, chunks.length) }, () => geminiWorker())
        );
      }

      // Server-side MyMemory fallback (works reliably from cloud server IPs across all 8 languages)
      const stillMissingForMyMemory = missing.filter((t) => !translations[t]);
      if (stillMissingForMyMemory.length > 0 && Date.now() >= serverMyMemoryCooldownUntilMs) {
        const mmTarget = targetLang === 'zh' ? 'zh-CN' : targetLang;
        const mmSlice = stillMissingForMyMemory.slice(0, 32);
        const MM_CONCURRENCY = 6;
        let mmCursor = 0;
        let mmRateLimited = false;
        const mmWorker = async () => {
          while (mmCursor < mmSlice.length && !mmRateLimited) {
            const idx = mmCursor;
            mmCursor += 1;
            const text = mmSlice[idx];
            if (!text || text.length > 500) continue;
            const srcLang = detectTextSourceLangServer(text);
            const mmSource = srcLang === 'zh' ? 'zh-CN' : srcLang;
            if (mmSource === mmTarget) continue;
            try {
              const { masked, restore } = maskBrandTermsForTranslation(text);
              const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
                masked
              )}&langpair=${encodeURIComponent(`${mmSource}|${mmTarget}`)}`;
              const resp = await fetch(mmUrl, {
                signal: AbortSignal.timeout(4000),
                headers: { Accept: 'application/json' },
              });
              if (resp.status === 429) {
                mmRateLimited = true;
                serverMyMemoryCooldownUntilMs = Date.now() + 60_000;
                break;
              }
              if (!resp.ok) continue;
              const json = (await resp.json()) as {
                responseStatus?: number;
                responseData?: { translatedText?: string };
              };
              const rawCandidate =
                typeof json?.responseData?.translatedText === 'string'
                  ? decodeBasicHtmlEntitiesServer(json.responseData.translatedText).trim()
                  : '';
              const candidate = sanitizeTranslatedBrandTerms(
                text,
                restore(rawCandidate),
                targetLang
              ).trim();
              if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|PLEASE SELECT TWO DISTINCT/i.test(candidate)) {
                if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(candidate)) {
                  mmRateLimited = true;
                  serverMyMemoryCooldownUntilMs = Date.now() + 5 * 60_000;
                  break;
                }
                continue;
              }
              if (
                json?.responseStatus === 200 &&
                candidate &&
                !isUntranslatedIdentity(text, candidate, targetLang)
              ) {
                translations[text] = candidate;
                newEntries[text] = candidate;
              }
            } catch {
              // Fall through gracefully
            }
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(MM_CONCURRENCY, mmSlice.length) }, () => mmWorker())
        );
      }

      // Tertiary server-side GTX fallback for remaining untranslated items when not rate-limited
      const stillMissingForServer = missing.filter((t) => !translations[t]);
      if (stillMissingForServer.length > 0 && Date.now() >= serverGtxCooldownUntilMs) {
        const gtxTarget = targetLang === 'zh' ? 'zh-CN' : targetLang;
        const gtxSlice = stillMissingForServer.slice(0, 18);
        let gtxCursor = 0;
        let gtxLimited = false;
        const gtxWorker = async () => {
          while (gtxCursor < gtxSlice.length && !gtxLimited) {
            const idx = gtxCursor;
            gtxCursor += 1;
            const text = gtxSlice[idx];
            try {
              const { masked, restore } = maskBrandTermsForTranslation(text);
              const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
                gtxTarget
              )}&dt=t&q=${encodeURIComponent(masked)}`;
              const resp = await fetch(gtxUrl, { signal: AbortSignal.timeout(3000) });
              if (resp.status === 429) {
                gtxLimited = true;
                serverGtxCooldownUntilMs = Date.now() + 5 * 60_000;
                break;
              }
              if (!resp.ok) continue;
              const json = (await resp.json()) as unknown;
              if (Array.isArray(json) && Array.isArray(json[0])) {
                const rawTr = decodeBasicHtmlEntitiesServer(
                  (json[0] as unknown[])
                    .map((part) => (Array.isArray(part) && typeof part[0] === 'string' ? part[0] : ''))
                    .join('')
                ).trim();
                const tr = sanitizeTranslatedBrandTerms(text, restore(rawTr), targetLang).trim();
                if (tr && !isUntranslatedIdentity(text, tr, targetLang)) {
                  translations[text] = tr;
                  newEntries[text] = tr;
                }
              }
            } catch {
              // Continue cleanly; client browser GTX fallback handles any remainder
            }
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(4, gtxSlice.length) }, () => gtxWorker())
        );
      }

      persistTranslationCacheDelta(targetLang, newEntries);

      const untranslated = missing.filter((t) => !translations[t]);
      res.json({ ok: true, targetLang, translations, untranslated });
    } catch {
      res.status(500).json({ error: 'TRANSLATE_FAILED', translations: {}, untranslated: [] });
    }
  });

  // Member Auth: Register (Email & Password + Auto Recovery Key)
  app.post('/backend/member-auth/register', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`register:${clientIp}`, 12, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'สมัครสมาชิกบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const displayName = sanitizeFanText(body?.displayName, 40);
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';

      if (displayName.length < 2) {
        res.status(400).json({
          error: 'INVALID_DISPLAY_NAME',
          message: 'กรุณากรอกชื่อแสดงผล (พี่ไพรซ์) อย่างน้อย 2 ตัวอักษร',
        });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({
          error: 'INVALID_EMAIL',
          message: 'รูปแบบอีเมลไม่ถูกต้อง',
        });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร',
        });
        return;
      }

      const spamHit = detectTextSpamOrAdultKeyword(displayName);
      if (spamHit) {
        res.status(400).json({ error: 'INVALID_DISPLAY_NAME', message: spamHit });
        return;
      }

      const { hash: passwordHash, salt } = await hashSecretValue(password);
      const recoveryKey = generateRecoveryCode();
      const { hash: recoveryHash, salt: recoverySalt } = await hashSecretValue(recoveryKey);
      const now = Date.now();
      const created: StoredFanMember = {
        id: `mem-user-${now}-${crypto.randomBytes(4).toString('hex')}`,
        displayName,
        email,
        provider: 'email',
        passwordHash,
        salt,
        recoveryHash,
        recoverySalt,
        createdAt: now,
      };

      const registered = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        if (members.some((m) => m.email === email)) {
          return false;
        }
        await writeJsonAtomic(fanMembersFile, [...members, created]);
        return true;
      });
      if (!registered) {
        res.status(409).json({
          error: 'EMAIL_EXISTS',
          message: 'อีเมลนี้ถูกสมัครสมาชิกแล้ว กรุณาเข้าสู่ระบบ',
        });
        return;
      }

      const publicUser = toPublicMemberUser(created);
      const token = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, token);
      res.status(201).json({ ok: true, token, user: publicUser, recoveryKey });
    } catch {
      res.status(500).json({
        error: 'REGISTER_FAILED',
        message: 'ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Member Auth: Login (Email & Password)
  app.post('/backend/member-auth/login', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`login:${clientIp}`, 20, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';

      const members = await readFanMembersFile(fanMembersFile);
      const found = members.find((m) => m.email === email);
      if (!found) {
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
        });
        return;
      }

      if (!found.passwordHash || !found.salt) {
        res.status(401).json({
          error: 'SOCIAL_ONLY_ACCOUNT',
          message: `บัญชีนี้ลงทะเบียนผ่าน ${found.provider === 'x' ? 'X' : 'Google'} กรุณากดเข้าสู่ระบบด้วยปุ่ม ${found.provider === 'x' ? 'X' : 'Google'} หรือรีเซ็ตรหัสผ่าน`,
        });
        return;
      }

      if (!(await verifySecretValue(password, found.passwordHash, found.salt))) {
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
        });
        return;
      }

      const publicUser = toPublicMemberUser(found);
      const token = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, token);
      res.json({ ok: true, token, user: publicUser });
    } catch {
      res.status(500).json({
        error: 'LOGIN_FAILED',
        message: 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Member Auth: Legacy Firebase Google Sign-In disabled (migrated to PocketBase & Member Password / X OAuth)
  app.post('/backend/member-auth/google', async (_req: Request, res: Response) => {
    res.status(410).json({
      error: 'GOOGLE_FIREBASE_REMOVED',
      message: 'การเข้าสู่ระบบผ่าน Firebase ถูกปิดใช้งานแล้ว กรุณาใช้อีเมลหรือบัญชี X แทน',
    });
  });

  // Member Auth: X (Twitter) OAuth 2.0 Configuration Status
  app.get('/backend/auth/x/status', (req: Request, res: Response) => {
    const clientId = (process.env.X_CLIENT_ID || '').trim().replace(/^['"]+|['"]+$/g, '');
    const clientSecret = (process.env.X_CLIENT_SECRET || '').trim().replace(/^['"]+|['"]+$/g, '');
    const baseUrl = resolveOAuthBaseUrl(req);
    res.json({
      configured: Boolean(clientId),
      hasClientSecret: Boolean(clientSecret),
      clientIdPrefix: clientId ? `${clientId.slice(0, 8)}...` : '',
      callbackUrl: `${baseUrl}/backend/auth/x/callback`,
    });
  });

  // Member Auth: X (Twitter) OAuth 2.0 PKCE Authorization URL
  app.get('/backend/auth/x/url', (req: Request, res: Response) => {
    const clientId = (process.env.X_CLIENT_ID || '').trim().replace(/^['"]+|['"]+$/g, '');
    const baseUrl = resolveOAuthBaseUrl(req);
    const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin.trim() : '';
    let openerOrigin = baseUrl;
    if (requestedOrigin) {
      try {
        const parsed = new URL(requestedOrigin);
        if (
          parsed.origin === baseUrl ||
          (parsed.protocol === 'https:' && parsed.hostname.endsWith('.run.app'))
        ) {
          openerOrigin = parsed.origin;
        }
      } catch {
        // Fallback to baseUrl
      }
    }

    const redirectUri = `${openerOrigin}/backend/auth/x/callback`;
    if (!clientId) {
      res.status(503).json({
        error: 'X_OAUTH_NOT_CONFIGURED',
        callbackUrl: redirectUri,
        message: 'ยังไม่ได้ตั้งค่า X_CLIENT_ID และ X_CLIENT_SECRET ใน Secrets ของระบบ',
      });
      return;
    }

    const state = crypto.randomBytes(24).toString('base64url');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    // Prune expired states and enforce max capacity
    const now = Date.now();
    for (const [k, v] of xOAuthStates.entries()) {
      if (v.expiresAt < now) xOAuthStates.delete(k);
    }
    while (xOAuthStates.size >= 2000) {
      const oldestKey = xOAuthStates.keys().next().value;
      if (!oldestKey) break;
      xOAuthStates.delete(oldestKey);
    }
    xOAuthStates.set(state, { codeVerifier, redirectUri, openerOrigin, expiresAt: now + 10 * 60 * 1000 });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'users.read tweet.read',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    res.json({ url: `https://x.com/i/oauth2/authorize?${params.toString()}` });
  });

  // Member Auth: X (Twitter) OAuth 2.0 PKCE Callback (handles with or without trailing slash)
  app.get(['/backend/auth/x/callback', '/backend/auth/x/callback/'], async (req: Request, res: Response) => {
    let targetOrigin = resolveOAuthBaseUrl(req);
    const sendPopupError = (message: string) => {
      const safeJson = JSON.stringify({ type: 'X_OAUTH_ERROR', message });
      const safeOrigin = JSON.stringify(targetOrigin);
      res.status(400).send(
        `<!doctype html><html><body><script>if(window.opener){window.opener.postMessage(${safeJson},${safeOrigin});}window.close();</script><p>${escapeHtml(message)}</p></body></html>`
      );
    };

    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

      const savedState = state ? xOAuthStates.get(state) : undefined;
      if (savedState?.openerOrigin) {
        targetOrigin = savedState.openerOrigin;
      }

      if (oauthError) {
        if (state) xOAuthStates.delete(state);
        sendPopupError('การเข้าสู่ระบบด้วย X ถูกยกเลิก');
        return;
      }
      if (!code || !state) {
        sendPopupError('ข้อมูลตอบกลับจาก X ไม่ครบถ้วน');
        return;
      }

      xOAuthStates.delete(state);
      if (!savedState || Date.now() > savedState.expiresAt) {
        sendPopupError('เซสชันการเชื่อมต่อ X หมดอายุ กรุณาลองใหม่');
        return;
      }

      const clientId = (process.env.X_CLIENT_ID || '').trim().replace(/^['"]+|['"]+$/g, '');
      const clientSecret = (process.env.X_CLIENT_SECRET || '').trim().replace(/^['"]+|['"]+$/g, '');
      const redirectUri = savedState.redirectUri || `${resolveOAuthBaseUrl(req)}/backend/auth/x/callback`;

      const tokenHeaders: Record<string, string> = {
        'Content-Type': 'application/x-www-form-urlencoded',
      };
      if (clientSecret) {
        const basicCreds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        tokenHeaders.Authorization = `Basic ${basicCreds}`;
      }

      const tokenBody = new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        client_id: clientId,
        redirect_uri: redirectUri,
        code_verifier: savedState.codeVerifier,
      });

      const tokenResp = await fetch('https://api.x.com/2/oauth2/token', {
        method: 'POST',
        headers: tokenHeaders,
        body: tokenBody.toString(),
      });
      const tokenData = (await tokenResp.json().catch(() => ({}))) as {
        access_token?: string;
        error?: string;
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        console.warn('X OAuth token exchange failed:', tokenResp.status, tokenData.error || '');
        sendPopupError('ไม่สามารถแลกโทเค็นกับ X ได้ กรุณาตรวจสอบ Callback URI และ X Client Secret');
        return;
      }

      const meResp = await fetch(
        'https://api.x.com/2/users/me?user.fields=profile_image_url,username,name',
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        }
      );
      const meData = (await meResp.json().catch(() => ({}))) as {
        data?: { id?: string; name?: string; username?: string; profile_image_url?: string };
      };
      const xUser = meData.data;
      if (!meResp.ok || !xUser?.id) {
        sendPopupError('ไม่สามารถดึงข้อมูลผู้ใช้จาก X ได้');
        return;
      }

      const existing = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const syntheticEmail = `${xUser.username || xUser.id}@x.prizefordice.local`.toLowerCase();
        let record = members.find(
          (m) => m.xUserId === xUser.id || m.email === syntheticEmail
        );
        const now = Date.now();

        if (!record) {
          const rawName = xUser.name || `@${xUser.username}` || 'PRIZE';
          const cleanName = sanitizeFanText(rawName, 40) || 'PRIZE';
          record = {
            id: `mem-user-${now}-${crypto.randomBytes(4).toString('hex')}`,
            displayName: cleanName.length >= 2 ? cleanName : 'PRIZE Member',
            email: syntheticEmail,
            provider: 'x',
            xUserId: xUser.id,
            xUsername: xUser.username || undefined,
            avatarUrl: xUser.profile_image_url,
            passwordHash: '',
            salt: '',
            createdAt: now,
          };
          await writeJsonAtomic(fanMembersFile, [...members, record]);
        } else {
          record = {
            ...record,
            xUserId: record.xUserId || xUser.id,
            xUsername: xUser.username || record.xUsername,
            avatarUrl: record.avatarUrl || xUser.profile_image_url,
          };
          await writeJsonAtomic(
            fanMembersFile,
            members.map((m) => (m.id === record!.id ? record! : m))
          );
        }
        return record;
      });

      const publicUser = toPublicMemberUser(existing);
      const token = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, token);

      const safePayload = JSON.stringify({
        type: 'X_OAUTH_SUCCESS',
        token,
        user: publicUser,
      });
      const safeOrigin = JSON.stringify(targetOrigin);
      res.send(
        `<!doctype html><html><body><script>if(window.opener){window.opener.postMessage(${safePayload},${safeOrigin});}window.close();</script><p>เข้าสู่ระบบสำเร็จ กำลังปิดหน้าต่าง...</p></body></html>`
      );
    } catch {
      sendPopupError('เกิดข้อผิดพลาดระหว่างเชื่อมต่อบัญชี X');
    }
  });

  // Member Auth: Forgot Password (Strict Registered-Email 6-Digit OTP Delivery)
  app.post('/backend/member-auth/forgot-password', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`forgot:${clientIp}`, 8, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งคำขอรีเซ็ตรหัสผ่านบ่อยเกินไป กรุณารอสักครู่',
        });
        return;
      }

      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'INVALID_EMAIL', message: 'รูปแบบอีเมลไม่ถูกต้อง' });
        return;
      }

      const members = await readFanMembersFile(fanMembersFile);
      const found = members.find((m) => m.email === email);

      // Strict check: only previously registered accounts may request OTP
      if (!found) {
        res.status(404).json({
          error: 'EMAIL_NOT_REGISTERED',
          message:
            'ไม่พบอีเมลนี้ในระบบสมาชิก กรุณาใช้อีเมลที่เคยสมัครสมาชิกกับ PRIZE FOR DICE เท่านั้น',
        });
        return;
      }

      if ((found.provider === 'google' || found.provider === 'x') && !found.passwordHash) {
        res.status(400).json({
          error: 'SOCIAL_ONLY_ACCOUNT',
          message: `บัญชีนี้เชื่อมต่อด้วย ${found.provider === 'x' ? 'X' : 'Google'} กรุณาเข้าสู่ระบบผ่านปุ่ม ${found.provider === 'x' ? 'X' : 'Google'}`,
        });
        return;
      }

      const resendKey = (process.env.RESEND_API_KEY || '').trim();
      if (!resendKey) {
        res.status(503).json({
          error: 'EMAIL_SERVICE_NOT_CONFIGURED',
          message:
            'ระบบส่งอีเมล OTP ยังไม่ได้ตั้งค่าบนเซิร์ฟเวอร์ (RESEND_API_KEY) — หากคุณมีรหัสกู้คืนบัญชี (Recovery Key 8 หลัก) สามารถกรอกในส่วนที่ 2 เพื่อตั้งรหัสผ่านใหม่ได้ทันที',
        });
        return;
      }

      const otp = String(crypto.randomInt(100000, 999999));
      const { hash: otpHash, salt: otpSalt } = await hashSecretValue(otp);
      const otpNow = Date.now();
      for (const [k, v] of emailOtpResetMap.entries()) {
        if (v.expiresAt < otpNow) emailOtpResetMap.delete(k);
      }
      while (emailOtpResetMap.size >= 2000) {
        const oldestKey = emailOtpResetMap.keys().next().value;
        if (!oldestKey) break;
        emailOtpResetMap.delete(oldestKey);
      }
      emailOtpResetMap.set(email, {
        otpHash,
        otpSalt,
        expiresAt: otpNow + 15 * 60 * 1000,
      });

      const fromEmail =
        (process.env.RESEND_FROM_EMAIL || '').trim() || 'PRIZE FOR DICE <onboarding@resend.dev>';
      const mailResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(5000),
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: 'รหัส OTP ตั้งรหัสผ่านใหม่ — PRIZE FOR DICE',
          html: `
            <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #E6E3EF;border-radius:16px">
              <p style="font-size:12px;letter-spacing:0.12em;color:#6D4AFF;font-weight:700;margin:0 0 8px">PRIZE FOR DICE · PASSWORD RESET</p>
              <h2 style="margin:0 0 12px;color:#22212A">รหัสยืนยันตัวตน (OTP) ของคุณ</h2>
              <p style="color:#555264;line-height:1.6">สวัสดีพี่ไพรซ์ <strong>${escapeHtml(found.displayName)}</strong>,</p>
              <p style="color:#555264;line-height:1.6">กรุณานำรหัส OTP 6 หลักด้านล่างไปกรอกใน <strong>ส่วนที่ 2: ยืนยัน OTP และตั้งรหัสผ่านใหม่</strong> บนเว็บไซต์ (รหัสมีอายุ 15 นาที):</p>
              <div style="margin:20px 0;padding:16px;background:#F6F4FF;border:1px solid #D8CEFF;border-radius:12px;text-align:center">
                <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#4930A8">${otp}</span>
              </div>
              <p style="font-size:12px;color:#777584">หากคุณไม่ได้เป็นผู้ส่งคำขอนี้ สามารถละเว้นอีเมลฉบับนี้ได้ทันที</p>
            </div>
          `,
        }),
      });
      if (!mailResp.ok) {
        emailOtpResetMap.delete(email);
        res.status(502).json({
          error: 'EMAIL_SEND_FAILED',
          message:
            'ไม่สามารถส่งอีเมล OTP ได้ในขณะนี้ กรุณาตรวจสอบอีกครั้งหรือใช้รหัสกู้คืนบัญชี (Recovery Key) แทน',
        });
        return;
      }

      res.json({
        ok: true,
        method: 'otp',
        message: `ส่งรหัส OTP 6 หลักไปยัง ${email} เรียบร้อยแล้ว กรุณานำรหัสจากอีเมลมากรอกในส่วนที่ 2 ด้านล่าง (ใช้ได้ภายใน 15 นาที)`,
      });
    } catch {
      res.status(500).json({
        error: 'FORGOT_PASSWORD_FAILED',
        message: 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.post('/backend/member-auth/reset-password', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`reset-pw:${clientIp}`, 10, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ลองตั้งรหัสผ่านใหม่บ่อยเกินไป กรุณารอสักครู่',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'INVALID_EMAIL', message: 'รูปแบบอีเมลไม่ถูกต้อง' });
        return;
      }
      if (!code || code.length < 6) {
        res.status(400).json({
          error: 'INVALID_RESET_CODE',
          message: 'กรุณากรอกรหัส OTP 6 หลัก หรือ Recovery Key 8 หลักให้ครบถ้วน',
        });
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร',
        });
        return;
      }

      const { hash: passwordHash, salt } = await hashSecretValue(newPassword);
      const nextRecoveryKey = generateRecoveryCode();
      const { hash: recoveryHash, salt: recoverySalt } = await hashSecretValue(nextRecoveryKey);

      const resetResult = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const found = members.find((m) => m.email === email);
        if (!found) {
          return { status: 'not_found' as const };
        }

        let authorized = false;
        const pendingOtp = emailOtpResetMap.get(email);
        if (pendingOtp && Date.now() <= pendingOtp.expiresAt) {
          if (await verifySecretValue(code, pendingOtp.otpHash, pendingOtp.otpSalt)) {
            authorized = true;
            emailOtpResetMap.delete(email);
          }
        }
        if (!authorized && found.recoveryHash && found.recoverySalt) {
          if (await verifySecretValue(code, found.recoveryHash, found.recoverySalt)) {
            authorized = true;
          }
        }

        if (!authorized) {
          return { status: 'mismatch' as const };
        }

        const nextMember: StoredFanMember = {
          ...found,
          passwordHash,
          salt,
          recoveryHash,
          recoverySalt,
        };
        await writeJsonAtomic(
          fanMembersFile,
          members.map((m) => (m.id === found.id ? nextMember : m))
        );
        return { status: 'ok' as const, updated: nextMember };
      });

      if (resetResult.status === 'not_found') {
        res.status(404).json({
          error: 'EMAIL_NOT_REGISTERED',
          message: 'ไม่พบอีเมลนี้ในระบบสมาชิก กรุณาตรวจสอบอีเมลที่เคยสมัครไว้อีกครั้ง',
        });
        return;
      }
      if (resetResult.status === 'mismatch') {
        res.status(400).json({
          error: 'RESET_CODE_MISMATCH',
          message: 'รหัส OTP หรือ Recovery Key ไม่ถูกต้อง หรือหมดอายุแล้ว',
        });
        return;
      }

      const publicUser = toPublicMemberUser(resetResult.updated);
      const token = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, token);
      res.json({
        ok: true,
        token,
        user: publicUser,
        recoveryKey: nextRecoveryKey,
      });
    } catch {
      res.status(500).json({
        error: 'RESET_PASSWORD_ERROR',
        message: 'ไม่สามารถเปลี่ยนรหัสผ่านได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.get(
    '/backend/member-auth/me',
    (req: Request, res: Response, next: NextFunction) => {
      if (req.query.optional === '1' && !extractMemberToken(req)) {
        res.json({ ok: false, authenticated: false, user: null });
        return;
      }
      next();
    },
    requireMemberSession,
    (req: MemberRequest, res: Response) => {
      res.json({ ok: true, authenticated: true, user: req.memberUser, token: req.memberToken });
    }
  );

  // Member Auth: Legacy Firebase Google linking disabled
  app.post('/backend/member-auth/link-google', requireMemberSession, async (_req: MemberRequest, res: Response) => {
    res.status(410).json({
      error: 'GOOGLE_FIREBASE_REMOVED',
      message: 'การเชื่อมต่อบัญชี Firebase Google ถูกยกเลิกแล้ว',
    });
  });

  app.post('/backend/member-auth/logout', (req: Request, res: Response) => {
    const token = extractMemberToken(req);
    if (token) {
      revokeMemberToken(token);
    }
    clearMemberSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Member Account Dashboard: Rename Display Name (7-Day Cooldown Enforced)
  app.patch('/backend/member-auth/profile', requireMemberSession, async (req: MemberRequest, res: Response) => {
    try {
      const nextName = sanitizeFanText(req.body?.displayName, 40);
      if (nextName.length < 2) {
        res.status(400).json({
          error: 'INVALID_DISPLAY_NAME',
          message: 'กรุณากรอกชื่อแสดงผลอย่างน้อย 2 ตัวอักษร',
        });
        return;
      }

      const spamHit = detectTextSpamOrAdultKeyword(nextName);
      if (spamHit) {
        res.status(400).json({ error: 'INVALID_DISPLAY_NAME', message: spamHit });
        return;
      }

      const profileOutcome = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const currentMember = members.find((m) => m.id === req.memberUser!.id);
        if (!currentMember) {
          return { status: 'not_found' as const };
        }

        if (nextName === currentMember.displayName) {
          return { status: 'unchanged' as const, member: currentMember };
        }

        const now = Date.now();
        if (
          typeof currentMember.lastRenamedAt === 'number' &&
          now - currentMember.lastRenamedAt < RENAME_COOLDOWN_MS
        ) {
          return {
            status: 'cooldown' as const,
            nextAllowedAt: currentMember.lastRenamedAt + RENAME_COOLDOWN_MS,
          };
        }

        const updatedMember: StoredFanMember = {
          ...currentMember,
          displayName: nextName,
          lastRenamedAt: now,
        };
        await writeJsonAtomic(
          fanMembersFile,
          members.map((m) => (m.id === updatedMember.id ? updatedMember : m))
        );
        return { status: 'updated' as const, updatedMember, now };
      });

      if (profileOutcome.status === 'not_found') {
        res.status(404).json({ error: 'MEMBER_NOT_FOUND', message: 'ไม่พบบัญชีสมาชิก' });
        return;
      }
      if (profileOutcome.status === 'unchanged') {
        res.json({
          ok: true,
          token: req.memberToken,
          user: toPublicMemberUser(profileOutcome.member),
        });
        return;
      }
      if (profileOutcome.status === 'cooldown') {
        const nextDateLabel = new Date(profileOutcome.nextAllowedAt).toLocaleDateString('th-TH', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
        res.status(429).json({
          error: 'RENAME_COOLDOWN',
          nextRenameAt: profileOutcome.nextAllowedAt,
          message: `สามารถเปลี่ยนชื่อได้ 1 ครั้งทุก 7 วัน (เปลี่ยนได้อีกครั้งวันที่ ${nextDateLabel})`,
        });
        return;
      }

      const { updatedMember, now } = profileOutcome;

      // Update display name on member's existing community gallery posts cleanly
      await withFileLock(cmsStateFile, async () => {
        const [cmsState, backupFan] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache: true }),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
        ]);
        const combinedFan = mergeFanGalleryArrays(cmsState.fanGalleryItems, backupFan);
        if (combinedFan.length > 0) {
          let changed = false;
          const nextFanItems = combinedFan.map((item) => {
            if (item.uploadedById === updatedMember.id) {
              changed = true;
              return {
                ...item,
                uploadedByName: nextName,
                exifMeta: `Verified PRIZE · ${nextName}`,
              };
            }
            return item;
          });
          if (changed) {
            const currentMeta =
              cmsState._meta && typeof cmsState._meta === 'object' && !Array.isArray(cmsState._meta)
                ? { ...(cmsState._meta as Record<string, number>) }
                : {};
            currentMeta.fanGalleryItems = now;
            await Promise.all([
              writeJsonAtomic(cmsStateFile, {
                ...cmsState,
                fanGalleryItems: nextFanItems,
                _meta: currentMeta,
                _updatedAt: now,
              }),
              writeJsonAtomic(fanGalleryBackupFile, nextFanItems),
            ]);
          }
        }
      });

      const publicUser = toPublicMemberUser(updatedMember);
      const nextToken = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, nextToken);
      res.json({ ok: true, token: nextToken, user: publicUser });
    } catch {
      res.status(500).json({
        error: 'PROFILE_UPDATE_FAILED',
        message: 'ไม่สามารถเปลี่ยนชื่อได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Helper to remove old uploaded fan avatar safely (local repo disk + metadata)
  const removeOldLocalAvatarFile = async (oldUrl?: string) => {
    if (!oldUrl) return;
    const objectKey = extractLocalUploadKeyFromUrl(oldUrl);
    if (!objectKey || !objectKey.startsWith('fan-avatars/')) return;
    await deleteManagedMediaUrls([oldUrl]);
  };

  const syncMemberAvatarInGallery = async (memberId: string, nextAvatarUrl?: string) => {
    await withFileLock(cmsStateFile, async () => {
      const now = Date.now();
      const [cmsState, backupFan] = await Promise.all([
        readCmsStateFile(cmsStateFile, { bypassCache: true }),
        readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
      ]);
      const combinedFan = mergeFanGalleryArrays(cmsState.fanGalleryItems, backupFan);
      if (combinedFan.length === 0) return;

      let changed = false;
      const nextFanItems = combinedFan.map((item) => {
        if (item.uploadedById === memberId) {
          changed = true;
          return {
            ...item,
            uploadedByAvatar: nextAvatarUrl || undefined,
          };
        }
        return item;
      });
      if (!changed) return;

      const currentMeta =
        cmsState._meta && typeof cmsState._meta === 'object' && !Array.isArray(cmsState._meta)
          ? { ...(cmsState._meta as Record<string, number>) }
          : {};
      currentMeta.fanGalleryItems = now;
      await Promise.all([
        writeJsonAtomic(cmsStateFile, {
          ...cmsState,
          fanGalleryItems: nextFanItems,
          _meta: currentMeta,
          _updatedAt: now,
        }),
        writeJsonAtomic(fanGalleryBackupFile, nextFanItems),
      ]);
    });
  };

  // Member Account Dashboard: Upload / Update Profile Avatar
  app.post(
    '/backend/member-auth/avatar',
    requireMemberSession,
    express.raw({
      type: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
      limit: '5mb',
    }),
    async (req: MemberRequest, res: Response) => {
      try {
        req.setTimeout?.(0);
        const clientIp = req.ip || 'unknown';
        const memberId = req.memberUser!.id;
        if (
          !checkFanUploadRateLimit(`avatar-ip:${clientIp}`, 30, 15 * 60 * 1000) ||
          !checkFanUploadRateLimit(`avatar-user:${memberId}`, 15, 15 * 60 * 1000)
        ) {
          res.status(429).json({
            error: 'RATE_LIMITED',
            message: 'เปลี่ยนรูปโปรไฟล์บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
          });
          return;
        }

        const rawMime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const mediaSpec = FAN_UPLOAD_MIME_EXT[rawMime];
        if (!mediaSpec || mediaSpec.kind !== 'image') {
          res.status(400).json({
            error: 'UNSUPPORTED_AVATAR_TYPE',
            message: 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG หรือ WEBP เท่านั้น',
          });
          return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'EMPTY_FILE', message: 'ไม่พบข้อมูลรูปภาพที่อัปโหลด' });
          return;
        }
        if (req.body.length > 5 * 1024 * 1024) {
          res.status(400).json({
            error: 'AVATAR_TOO_LARGE',
            message: 'ขนาดรูปโปรไฟล์ต้องไม่เกิน 5 MB',
          });
          return;
        }
        if (!matchesMediaMagicBytes(req.body, mediaSpec.ext)) {
          res.status(400).json({
            error: 'INVALID_MEDIA_SIGNATURE',
            message: 'ไฟล์รูปภาพไม่ถูกต้องหรือไม่ตรงกับนามสกุลไฟล์',
          });
          return;
        }

        const modCheck = await runGeminiModeration({
          mediaBuffer: req.body,
          mimeType: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime,
          textSummary: `Member profile avatar upload by ${req.memberUser!.displayName}`,
        });
        if (!modCheck.ok) {
          res.status(modCheck.status).json({
            error: modCheck.error,
            message: modCheck.message,
          });
          return;
        }

        const now = Date.now();
        const suffix = crypto.randomBytes(4).toString('hex');
        let finalBuffer = req.body;
        let finalExt = mediaSpec.ext;
        let finalMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

        // Optimize avatar into compact 512x512 square WebP when ImageMagick convert is available
        const tmpIn = path.resolve(mediaCacheDir, `av-in-${now}-${suffix}.${mediaSpec.ext}`);
        const tmpOut = path.resolve(mediaCacheDir, `av-out-${now}-${suffix}.webp`);
        try {
          await fs.writeFile(tmpIn, req.body);
          await execFileAsync(
            'convert',
            [
              tmpIn,
              '-auto-orient',
              '-resize',
              '512x512^',
              '-gravity',
              'center',
              '-extent',
              '512x512',
              '-strip',
              '-quality',
              '85',
              tmpOut,
            ],
            { timeout: 12000 }
          );
          if (existsSync(tmpOut)) {
            const convertedBuf = await fs.readFile(tmpOut);
            if (convertedBuf.length > 0) {
              finalBuffer = convertedBuf;
              finalExt = 'webp';
              finalMime = 'image/webp';
            }
          }
        } catch {
          // Fallback to original validated image buffer cleanly
        } finally {
          await Promise.allSettled([fs.unlink(tmpIn), fs.unlink(tmpOut)]);
        }

        const filename = `avatar-${memberId.replace(/[^a-zA-Z0-9_-]/g, '')}-${now}-${suffix}.${finalExt}`;
        const persistedAvatar = await persistUploadedMedia(
          `fan-avatars/${filename}`,
          finalBuffer,
          finalMime,
          { category: 'fan-avatar', uploadedBy: memberId }
        );

        const nextAvatarUrl = persistedAvatar.url;
        const avatarSaveOutcome = await withFileLock(fanMembersFile, async () => {
          const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
          const currentMember = members.find((m) => m.id === memberId);
          if (!currentMember) return null;
          const prevAvatarUrl = currentMember.avatarUrl;
          const updatedMember: StoredFanMember = {
            ...currentMember,
            avatarUrl: nextAvatarUrl,
          };
          await writeJsonAtomic(
            fanMembersFile,
            members.map((m) => (m.id === updatedMember.id ? updatedMember : m))
          );
          return { updatedMember, prevAvatarUrl };
        });

        if (!avatarSaveOutcome) {
          res.status(404).json({ error: 'MEMBER_NOT_FOUND', message: 'ไม่พบบัญชีสมาชิก' });
          return;
        }
        await removeOldLocalAvatarFile(avatarSaveOutcome.prevAvatarUrl);
        await syncMemberAvatarInGallery(avatarSaveOutcome.updatedMember.id, nextAvatarUrl);

        const publicUser = toPublicMemberUser(avatarSaveOutcome.updatedMember);
        const nextToken = signMemberToken(publicUser);
        setMemberSessionCookie(req, res, nextToken);
        res.json({ ok: true, token: nextToken, user: publicUser });
      } catch {
        res.status(500).json({
          error: 'AVATAR_UPLOAD_FAILED',
          message: 'ไม่สามารถอัปเดตรูปโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
        });
      }
    }
  );

  // Member Account Dashboard: Remove Profile Avatar
  app.delete('/backend/member-auth/avatar', requireMemberSession, async (req: MemberRequest, res: Response) => {
    try {
      const outcome = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const currentMember = members.find((m) => m.id === req.memberUser!.id);
        if (!currentMember) return null;
        const prevAvatarUrl = currentMember.avatarUrl;
        const updatedMember: StoredFanMember = {
          ...currentMember,
          avatarUrl: undefined,
        };
        await writeJsonAtomic(
          fanMembersFile,
          members.map((m) => (m.id === updatedMember.id ? updatedMember : m))
        );
        return { updatedMember, prevAvatarUrl };
      });
      if (!outcome) {
        res.status(404).json({ error: 'MEMBER_NOT_FOUND', message: 'ไม่พบบัญชีสมาชิก' });
        return;
      }

      await removeOldLocalAvatarFile(outcome.prevAvatarUrl);
      await syncMemberAvatarInGallery(outcome.updatedMember.id, undefined);

      const publicUser = toPublicMemberUser(outcome.updatedMember);
      const nextToken = signMemberToken(publicUser);
      setMemberSessionCookie(req, res, nextToken);
      res.json({ ok: true, token: nextToken, user: publicUser });
    } catch {
      res.status(500).json({
        error: 'AVATAR_DELETE_FAILED',
        message: 'ไม่สามารถลบรูปโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Member Account Dashboard: Regenerate Recovery Key
  app.post('/backend/member-auth/recovery-key', requireMemberSession, async (req: MemberRequest, res: Response) => {
    try {
      const nextRecoveryKey = generateRecoveryCode();
      const { hash: recoveryHash, salt: recoverySalt } = await hashSecretValue(nextRecoveryKey);
      const updated = await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const found = members.find((m) => m.id === req.memberUser!.id);
        if (!found) return null;
        const nextMember: StoredFanMember = { ...found, recoveryHash, recoverySalt };
        await writeJsonAtomic(
          fanMembersFile,
          members.map((m) => (m.id === found.id ? nextMember : m))
        );
        return nextMember;
      });
      if (!updated) {
        res.status(404).json({ error: 'MEMBER_NOT_FOUND', message: 'ไม่พบบัญชีสมาชิก' });
        return;
      }
      res.json({ ok: true, recoveryKey: nextRecoveryKey, user: toPublicMemberUser(updated) });
    } catch {
      res.status(500).json({
        error: 'RECOVERY_KEY_ERROR',
        message: 'ไม่สามารถสร้างรหัสกู้คืนใหม่ได้',
      });
    }
  });

  // Member Account Dashboard: List My Posted Gallery Media
  app.get('/backend/member-auth/my-posts', requireMemberSession, async (req: MemberRequest, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.json({ ok: true, items: [], disabled: true });
      return;
    }
    try {
      const cmsState = await readCmsStateFile(cmsStateFile);
      const fanItems = Array.isArray(cmsState.fanGalleryItems) ? cmsState.fanGalleryItems : [];
      const memberId = req.memberUser!.id;
      const myPosts = fanItems.filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          (item as Record<string, unknown>).uploadedById === memberId
      );
      res.json({ ok: true, items: myPosts });
    } catch {
      res.status(500).json({ error: 'LOAD_POSTS_FAILED', message: 'ไม่สามารถโหลดรายการโพสต์ได้' });
    }
  });

  // Member Account OR Admin: Delete Posted Gallery Media
  app.delete('/backend/gallery/items/:id', async (req: MemberRequest, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'คลังภาพ Gallery ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const targetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      if (!targetId) {
        res.status(400).json({ error: 'INVALID_ID', message: 'ไม่พบรหัสรายการ' });
        return;
      }

      // Check Admin Bearer JWT first; otherwise verify PRIZE Member session
      let isAdminCaller = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const bearerToken = authHeader.slice('Bearer '.length).trim();
        const adminCheck = await verifyAdminBearerToken(bearerToken, fanMembersFile);
        if (adminCheck.ok) {
          isAdminCaller = true;
        }
      }

      let memberOwnerId: string | null = null;
      if (!isAdminCaller) {
        const memberToken = extractMemberToken(req);
        const decoded = memberToken ? verifyMemberToken(memberToken) : null;
        if (!decoded) {
          res.status(401).json({
            error: 'AUTH_REQUIRED',
            message: 'กรุณาเข้าสู่ระบบสมาชิกหรือแอดมินก่อนลบรายการ',
          });
          return;
        }
        memberOwnerId = decoded.id;
      }

      const deleteOutcome = await withFileLock(cmsStateFile, async () =>
        withFileLock(galleryCommentsFile, async () => {
          const [cmsState, backupFan] = await Promise.all([
            readCmsStateFile(cmsStateFile, { bypassCache: true }),
            readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
          ]);
          const fanItems = mergeFanGalleryArrays(cmsState.fanGalleryItems, backupFan);
          const match = fanItems.find((item) => item.id === targetId);

          if (!match) {
            return { status: 'not_found' as const };
          }

          if (!isAdminCaller && match.uploadedById !== memberOwnerId) {
            return { status: 'forbidden' as const };
          }

          const now = Date.now();
          const nextFanItems = fanItems.filter((item) => item.id !== targetId);
          const currentMeta =
            cmsState._meta && typeof cmsState._meta === 'object' && !Array.isArray(cmsState._meta)
              ? { ...(cmsState._meta as Record<string, number>) }
              : {};
          currentMeta.fanGalleryItems = now;

          const commentsMap = await readGalleryCommentsMap({ bypassCache: true });
          const hasItemComments = Object.hasOwn(commentsMap, targetId);
          if (hasItemComments) {
            delete commentsMap[targetId];
          }

          await Promise.all([
            writeJsonAtomic(cmsStateFile, {
              ...cmsState,
              fanGalleryItems: nextFanItems,
              _meta: currentMeta,
              _updatedAt: now,
            }),
            writeJsonAtomic(fanGalleryBackupFile, nextFanItems),
            ...(hasItemComments ? [writeJsonAtomic(galleryCommentsFile, commentsMap)] : []),
          ]);
          return { status: 'ok' as const, match, now };
        })
      );

      if (deleteOutcome.status === 'not_found') {
        res.status(404).json({ error: 'POST_NOT_FOUND', message: 'ไม่พบโพสต์ที่ต้องการลบ' });
        return;
      }
      if (deleteOutcome.status === 'forbidden') {
        res.status(403).json({
          error: 'FORBIDDEN_DELETE',
          message: 'คุณสามารถลบได้เฉพาะรูปภาพหรือวิดีโอที่ตนเองโพสต์เท่านั้น',
        });
        return;
      }

      const { match, now } = deleteOutcome;

      const extractFanMediaUrls = (item: Record<string, unknown>): string[] => {
        const urls = new Set<string>();
        if (typeof item.image === 'string') urls.add(item.image);
        if (Array.isArray(item.mediaItems)) {
          for (const entry of item.mediaItems) {
            if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).url === 'string') {
              urls.add(String((entry as Record<string, unknown>).url));
            }
          }
        }
        return Array.from(urls);
      };

      // Safely delete uploaded media files from local repo disk + metadata registry
      await deleteManagedMediaUrls(
        extractFanMediaUrls(match).filter((relImg) => {
          const key = extractLocalUploadKeyFromUrl(relImg);
          return Boolean(key && key.startsWith('fan-gallery/'));
        })
      );

      res.json({ ok: true, deletedId: targetId, updatedAt: now });
    } catch {
      res.status(500).json({
        error: 'DELETE_POST_FAILED',
        message: 'ไม่สามารถลบโพสต์ได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Member Account Dashboard: Delete Account & Owned Community Posts
  app.delete('/backend/member-auth/account', requireMemberSession, async (req: MemberRequest, res: Response) => {
    try {
      const memberId = req.memberUser!.id;
      await withFileLock(fanMembersFile, async () => {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const remaining = members.filter((m) => m.id !== memberId);
        await writeJsonAtomic(fanMembersFile, remaining);
      });

      const removedItems = await withFileLock(cmsStateFile, async () => {
        const [cmsState, backupFan] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache: true }),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
        ]);
        const combinedFan = mergeFanGalleryArrays(cmsState.fanGalleryItems, backupFan);
        if (combinedFan.length === 0) return [] as Array<Record<string, unknown>>;
        const owned = combinedFan.filter((item) => item.uploadedById === memberId);
        if (owned.length === 0) return owned;

        const now = Date.now();
        const nextFanItems = combinedFan.filter((item) => item.uploadedById !== memberId);
        const currentMeta =
          cmsState._meta && typeof cmsState._meta === 'object' && !Array.isArray(cmsState._meta)
            ? { ...(cmsState._meta as Record<string, number>) }
            : {};
        currentMeta.fanGalleryItems = now;
        await Promise.all([
          writeJsonAtomic(cmsStateFile, {
            ...cmsState,
            fanGalleryItems: nextFanItems,
            _meta: currentMeta,
            _updatedAt: now,
          }),
          writeJsonAtomic(fanGalleryBackupFile, nextFanItems),
        ]);
        return owned;
      });

      const urlsToDelete: string[] = [];
      for (const item of removedItems) {
        if (typeof item.image === 'string') urlsToDelete.push(item.image);
        if (Array.isArray(item.mediaItems)) {
          for (const entry of item.mediaItems) {
            if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).url === 'string') {
              urlsToDelete.push(String((entry as Record<string, unknown>).url));
            }
          }
        }
      }
      await deleteManagedMediaUrls(
        urlsToDelete.filter((relImg) => {
          const key = extractLocalUploadKeyFromUrl(relImg);
          return Boolean(key && key.startsWith('fan-gallery/'));
        })
      );

      // Remove comments authored by deleted member or belonging to deleted member posts
      await withFileLock(galleryCommentsFile, async () => {
        const commentsMap = await readGalleryCommentsMap({ bypassCache: true });
        let commentsChanged = false;
        for (const [postId, list] of Object.entries(commentsMap)) {
          const filtered = list.filter((c) => c.authorId !== memberId);
          if (filtered.length !== list.length) {
            commentsChanged = true;
            if (filtered.length === 0) {
              delete commentsMap[postId];
            } else {
              commentsMap[postId] = filtered;
            }
          }
        }
        if (commentsChanged) {
          await writeJsonAtomic(galleryCommentsFile, commentsMap);
        }
      });

      if (req.memberToken) {
        revokeMemberToken(req.memberToken);
      }
      clearMemberSessionCookie(req, res);
      res.json({ ok: true });
    } catch {
      res.status(500).json({
        error: 'DELETE_ACCOUNT_FAILED',
        message: 'ไม่สามารถลบบัญชีได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Public Engagement Metrics Persistence (Likes, Shares & Views for TODAY UPDATE, News & Gallery)
  app.post('/backend/engagement', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`engage:${clientIp}`, 240, 5 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งคำขอถี่เกินไป กรุณารอสักครู่',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const scope = body?.scope;
      const id = typeof body?.id === 'string' ? body.id.trim().slice(0, 80) : '';
      const action = body?.action;
      const baselineLikes =
        typeof body?.baselineLikes === 'number' && Number.isFinite(body.baselineLikes)
          ? Math.max(0, Math.floor(body.baselineLikes))
          : 0;
      const baselineViews =
        typeof body?.baselineViews === 'number' && Number.isFinite(body.baselineViews)
          ? Math.max(0, Math.floor(body.baselineViews))
          : 0;
      const baselineShares =
        typeof body?.baselineShares === 'number' && Number.isFinite(body.baselineShares)
          ? Math.max(0, Math.floor(body.baselineShares))
          : 0;

      if ((scope !== 'today-update' && scope !== 'news' && scope !== 'gallery') || !isSafeRecordKey(id)) {
        res.status(400).json({ error: 'INVALID_ENGAGEMENT_PAYLOAD' });
        return;
      }
      if (action !== 'like' && action !== 'unlike' && action !== 'view' && action !== 'share') {
        res.status(400).json({ error: 'INVALID_ENGAGEMENT_ACTION' });
        return;
      }

      const nextEntry = await withFileLock(cmsStateFile, async () => {
        const current = await readCmsStateFile(cmsStateFile, { bypassCache: true });
        const metricsBucket =
          current.engagementMetrics &&
          typeof current.engagementMetrics === 'object' &&
          !Array.isArray(current.engagementMetrics)
            ? {
                ...(current.engagementMetrics as Record<
                  string,
                  Record<string, { likesCount: number; viewsCount: number; sharesCount?: number; commentsCount?: number }>
                >),
              }
            : {};

        const scopeKey =
          scope === 'today-update' ? 'todayUpdates' : scope === 'news' ? 'news' : 'gallery';
        const scopeMap =
          metricsBucket[scopeKey] &&
          typeof metricsBucket[scopeKey] === 'object' &&
          !Array.isArray(metricsBucket[scopeKey])
            ? { ...metricsBucket[scopeKey] }
            : {};

        const listKey =
          scope === 'today-update' ? 'todayUpdates' : scope === 'news' ? 'news' : 'fanGalleryItems';
        const existingList = Array.isArray(current[listKey])
          ? ([...current[listKey]] as Array<Record<string, unknown>>)
          : null;
        const matchedItem = existingList?.find((item) => item && item.id === id);

        const existingEntry = Object.hasOwn(scopeMap, id) ? scopeMap[id] : undefined;
        const prevEntry = {
          likesCount:
            typeof existingEntry?.likesCount === 'number'
              ? existingEntry.likesCount
              : typeof matchedItem?.likesCount === 'number'
                ? matchedItem.likesCount
                : baselineLikes,
          viewsCount:
            typeof existingEntry?.viewsCount === 'number'
              ? existingEntry.viewsCount
              : typeof matchedItem?.viewsCount === 'number'
                ? matchedItem.viewsCount
                : baselineViews,
          sharesCount:
            typeof existingEntry?.sharesCount === 'number'
              ? existingEntry.sharesCount
              : typeof matchedItem?.sharesCount === 'number'
                ? matchedItem.sharesCount
                : baselineShares,
          commentsCount:
            typeof existingEntry?.commentsCount === 'number'
              ? existingEntry.commentsCount
              : typeof matchedItem?.commentsCount === 'number'
                ? matchedItem.commentsCount
                : 0,
        };

        const computed = {
          likesCount:
            action === 'like'
              ? prevEntry.likesCount + 1
              : action === 'unlike'
                ? Math.max(0, prevEntry.likesCount - 1)
                : prevEntry.likesCount,
          viewsCount: action === 'view' ? prevEntry.viewsCount + 1 : prevEntry.viewsCount,
          sharesCount: action === 'share' ? prevEntry.sharesCount + 1 : prevEntry.sharesCount,
          commentsCount: prevEntry.commentsCount,
        };

        scopeMap[id] = computed;
        metricsBucket[scopeKey] = scopeMap;

        const nextState: Record<string, unknown> = {
          ...current,
          engagementMetrics: metricsBucket,
        };

        if (existingList) {
          nextState[listKey] = existingList.map((item) =>
            item && item.id === id
              ? {
                  ...item,
                  likesCount: computed.likesCount,
                  viewsCount: computed.viewsCount,
                  sharesCount: computed.sharesCount,
                }
              : item
          );
        }

        await writeJsonAtomic(cmsStateFile, nextState);
        return computed;
      });

      res.json({
        ok: true,
        scope,
        id,
        likesCount: nextEntry.likesCount,
        viewsCount: nextEntry.viewsCount,
        sharesCount: nextEntry.sharesCount,
        commentsCount: nextEntry.commentsCount,
      });
    } catch {
      res.status(500).json({ error: 'ENGAGEMENT_SAVE_FAILED' });
    }
  });

  // Gallery Post Comments: List comments for an item (hydrated with fresh PRIZE member names/avatars)
  app.get('/backend/gallery/items/:id/comments', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.json({
        ok: true,
        itemId: typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '',
        comments: [],
        total: 0,
        disabled: true,
      });
      return;
    }
    try {
      const itemId = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
      if (!isSafeRecordKey(itemId)) {
        res.status(400).json({ error: 'INVALID_ID', comments: [] });
        return;
      }

      const [commentsMap, members] = await Promise.all([
        readGalleryCommentsMap(),
        readFanMembersFile(fanMembersFile).catch(() => [] as StoredFanMember[]),
      ]);
      const memberLookup = new Map(members.map((m) => [m.id, m]));
      const rawList = Object.hasOwn(commentsMap, itemId) ? commentsMap[itemId] : [];
      const comments = [...rawList]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => {
          const liveMember = memberLookup.get(c.authorId);
          return {
            ...c,
            authorName: liveMember?.displayName || c.authorName,
            authorAvatar: liveMember?.avatarUrl ?? c.authorAvatar,
            isVerifiedMember: Boolean(c.isVerifiedMember ?? true),
          };
        });

      res.json({ ok: true, itemId, comments, total: comments.length });
    } catch {
      res.status(500).json({ error: 'COMMENTS_READ_FAILED', comments: [] });
    }
  });

  // Gallery Post Comments: Create comment (PRIZE Member verified + spam/NSFW moderation)
  app.post('/backend/gallery/items/:id/comments', requireMemberSession, async (req: MemberRequest, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'คลังภาพ Gallery ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const itemId = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
      if (!isSafeRecordKey(itemId)) {
        res.status(400).json({ error: 'INVALID_ID', message: 'ไม่พบรหัสโพสต์' });
        return;
      }

      const clientIp = req.ip || 'unknown';
      const member = req.memberUser!;
      if (
        !checkFanUploadRateLimit(`comment-ip:${clientIp}`, 40, 10 * 60 * 1000) ||
        !checkFanUploadRateLimit(`comment-user:${member.id}`, 25, 10 * 60 * 1000)
      ) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งความคิดเห็นบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const text = sanitizeFanText(body?.text, 500);
      if (!text) {
        res.status(400).json({
          error: 'EMPTY_COMMENT',
          message: 'กรุณาพิมพ์ข้อความความคิดเห็นก่อนส่ง',
        });
        return;
      }

      const spamReason = detectTextSpamOrAdultKeyword(text);
      if (spamReason) {
        res.status(422).json({
          error: 'MODERATION_SPAM_REJECTED',
          message: spamReason,
        });
        return;
      }

      const geminiCheck = await runGeminiModeration({
        textSummary: `Gallery comment text: "${text}"`,
      });
      if (!geminiCheck.ok) {
        res.status(geminiCheck.status).json({
          error: geminiCheck.error,
          message: geminiCheck.message,
        });
        return;
      }

      const commentOutcome = await withFileLock(cmsStateFile, async () =>
        withFileLock(galleryCommentsFile, async () => {
          const now = Date.now();
          const [commentsMap, cmsState] = await Promise.all([
            readGalleryCommentsMap({ bypassCache: true }),
            readCmsStateFile(cmsStateFile, { bypassCache: true }),
          ]);

          const existingComments = Object.hasOwn(commentsMap, itemId) ? commentsMap[itemId] : [];
          if (
            existingComments.some(
              (c) =>
                c.authorId === member.id &&
                now - c.createdAt < 60_000 &&
                c.text.toLowerCase() === text.toLowerCase()
            )
          ) {
            return { status: 'duplicate' as const };
          }

          const newComment: StoredGalleryComment = {
            id: `gal-cmt-${now}-${crypto.randomBytes(3).toString('hex')}`,
            galleryItemId: itemId,
            authorId: member.id,
            authorName: member.displayName,
            authorAvatar: member.avatarUrl || undefined,
            isVerifiedMember: true,
            text,
            createdAt: now,
          };

          const nextComments = [newComment, ...existingComments].slice(0, 500);
          commentsMap[itemId] = nextComments;

          const metricsBucket =
            cmsState.engagementMetrics &&
            typeof cmsState.engagementMetrics === 'object' &&
            !Array.isArray(cmsState.engagementMetrics)
              ? {
                  ...(cmsState.engagementMetrics as Record<
                    string,
                    Record<string, { likesCount: number; viewsCount: number; sharesCount?: number; commentsCount?: number }>
                  >),
                }
              : {};
          const galleryMap =
            metricsBucket.gallery && typeof metricsBucket.gallery === 'object' && !Array.isArray(metricsBucket.gallery)
              ? { ...metricsBucket.gallery }
              : {};
          const prevGalleryEntry = Object.hasOwn(galleryMap, itemId)
            ? galleryMap[itemId]
            : { likesCount: 0, viewsCount: 0, sharesCount: 0 };
          galleryMap[itemId] = {
            ...prevGalleryEntry,
            commentsCount: nextComments.length,
          };
          metricsBucket.gallery = galleryMap;

          await Promise.all([
            writeJsonAtomic(galleryCommentsFile, commentsMap),
            writeJsonAtomic(cmsStateFile, {
              ...cmsState,
              engagementMetrics: metricsBucket,
            }),
          ]);

          return {
            status: 'ok' as const,
            comment: newComment,
            commentsCount: nextComments.length,
          };
        })
      );

      if (commentOutcome.status === 'duplicate') {
        res.status(422).json({
          error: 'DUPLICATE_COMMENT',
          message: 'คุณเพิ่งส่งข้อความเดียวกันไปแล้ว',
        });
        return;
      }

      res.status(201).json({
        ok: true,
        comment: commentOutcome.comment,
        commentsCount: commentOutcome.commentsCount,
      });
    } catch {
      res.status(500).json({
        error: 'COMMENT_SAVE_FAILED',
        message: 'ไม่สามารถบันทึกความคิดเห็นได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Gallery Post Comments: Delete own comment (or post owner / Admin)
  app.delete('/backend/gallery/items/:id/comments/:commentId', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'คลังภาพ Gallery ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const itemId = typeof req.params.id === 'string' ? req.params.id.trim().slice(0, 80) : '';
      const commentId =
        typeof req.params.commentId === 'string' ? req.params.commentId.trim().slice(0, 80) : '';
      if (!isSafeRecordKey(itemId) || !isSafeRecordKey(commentId)) {
        res.status(400).json({ error: 'INVALID_ID', message: 'ข้อมูลไม่ถูกต้อง' });
        return;
      }

      let isAdminCaller = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const bearerToken = authHeader.slice('Bearer '.length).trim();
        const adminCheck = await verifyAdminBearerToken(bearerToken, fanMembersFile);
        if (adminCheck.ok) {
          isAdminCaller = true;
        }
      }

      let memberId: string | null = null;
      if (!isAdminCaller) {
        const memberToken = extractMemberToken(req);
        const decoded = memberToken ? verifyMemberToken(memberToken) : null;
        if (!decoded) {
          res.status(401).json({
            error: 'AUTH_REQUIRED',
            message: 'กรุณาเข้าสู่ระบบก่อนลบความคิดเห็น',
          });
          return;
        }
        memberId = decoded.id;
      }

      const deleteCommentOutcome = await withFileLock(cmsStateFile, async () =>
        withFileLock(galleryCommentsFile, async () => {
          const [commentsMap, cmsState, backupFan] = await Promise.all([
            readGalleryCommentsMap({ bypassCache: true }),
            readCmsStateFile(cmsStateFile, { bypassCache: true }),
            readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
          ]);

          const existingComments = Object.hasOwn(commentsMap, itemId) ? commentsMap[itemId] : [];
          const targetComment = existingComments.find((c) => c.id === commentId);
          if (!targetComment) {
            return { status: 'not_found' as const };
          }

          const allItems = mergeFanGalleryArrays(cmsState.fanGalleryItems, backupFan);
          const targetPost = allItems.find((it) => it.id === itemId);
          const isPostOwner = Boolean(memberId && targetPost && targetPost.uploadedById === memberId);

          if (!isAdminCaller && targetComment.authorId !== memberId && !isPostOwner) {
            return { status: 'forbidden' as const };
          }

          const nextComments = existingComments.filter((c) => c.id !== commentId);
          if (nextComments.length === 0) {
            delete commentsMap[itemId];
          } else {
            commentsMap[itemId] = nextComments;
          }

          const metricsBucket =
            cmsState.engagementMetrics &&
            typeof cmsState.engagementMetrics === 'object' &&
            !Array.isArray(cmsState.engagementMetrics)
              ? {
                  ...(cmsState.engagementMetrics as Record<
                    string,
                    Record<string, { likesCount: number; viewsCount: number; sharesCount?: number; commentsCount?: number }>
                  >),
                }
              : {};
          const galleryMap =
            metricsBucket.gallery && typeof metricsBucket.gallery === 'object' && !Array.isArray(metricsBucket.gallery)
              ? { ...metricsBucket.gallery }
              : {};
          const prevGalleryEntry = Object.hasOwn(galleryMap, itemId)
            ? galleryMap[itemId]
            : { likesCount: 0, viewsCount: 0, sharesCount: 0 };
          galleryMap[itemId] = {
            ...prevGalleryEntry,
            commentsCount: nextComments.length,
          };
          metricsBucket.gallery = galleryMap;

          await Promise.all([
            writeJsonAtomic(galleryCommentsFile, commentsMap),
            writeJsonAtomic(cmsStateFile, {
              ...cmsState,
              engagementMetrics: metricsBucket,
            }),
          ]);
          return { status: 'ok' as const, commentsCount: nextComments.length };
        })
      );

      if (deleteCommentOutcome.status === 'not_found') {
        res.status(404).json({ error: 'COMMENT_NOT_FOUND', message: 'ไม่พบความคิดเห็นที่ต้องการลบ' });
        return;
      }
      if (deleteCommentOutcome.status === 'forbidden') {
        res.status(403).json({
          error: 'FORBIDDEN_DELETE',
          message: 'คุณสามารถลบได้เฉพาะความคิดเห็นของตนเองหรือโพสต์ของคุณเท่านั้น',
        });
        return;
      }

      res.json({
        ok: true,
        deletedId: commentId,
        commentsCount: deleteCommentOutcome.commentsCount,
      });
    } catch {
      res.status(500).json({
        error: 'COMMENT_DELETE_FAILED',
        message: 'ไม่สามารถลบความคิดเห็นได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Member-Verified Gallery Media Upload (Image PNG/JPG/WEBP <= 10MB & Video MP4/WEBM <= 25MB + Spam & NSFW check)
  app.post(
    '/backend/gallery/upload',
    requireMemberSession,
    express.raw({
      type: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'video/mp4', 'video/webm'],
      limit: '25mb',
    }),
    async (req: MemberRequest, res: Response) => {
      if (!FEATURE_FLAGS.galleryEnabled) {
        res.status(503).json({
          error: 'FEATURE_TEMPORARILY_DISABLED',
          message: 'คลังภาพ Gallery ปิดให้บริการชั่วคราว',
        });
        return;
      }
      try {
        req.setTimeout?.(0);
        const clientIp = req.ip || 'unknown';
        const memberId = req.memberUser!.id;
        if (
          !checkFanUploadRateLimit(`upload-ip:${clientIp}`, 60, 15 * 60 * 1000) ||
          !checkFanUploadRateLimit(`upload-user:${memberId}`, 45, 15 * 60 * 1000)
        ) {
          res.status(429).json({
            error: 'RATE_LIMITED',
            message: 'อัปโหลดบ่อยเกินไป เพื่อป้องกันสแปมกรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
          });
          return;
        }

        const rawMime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const mediaSpec = FAN_UPLOAD_MIME_EXT[rawMime];
        if (!mediaSpec) {
          res.status(400).json({
            error: 'UNSUPPORTED_MEDIA_TYPE',
            message: 'รองรับเฉพาะไฟล์รูปภาพ (PNG, JPG, WEBP) และวิดีโอ (MP4, WEBM) เท่านั้น',
          });
          return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'EMPTY_FILE', message: 'ไม่พบข้อมูลไฟล์ที่อัปโหลด' });
          return;
        }

        if (mediaSpec.kind === 'image' && req.body.length > 10 * 1024 * 1024) {
          res.status(400).json({
            error: 'IMAGE_TOO_LARGE',
            message: 'ขนาดไฟล์รูปภาพต้องไม่เกิน 10 MB',
          });
          return;
        }

        if (!matchesMediaMagicBytes(req.body, mediaSpec.ext)) {
          res.status(400).json({
            error: 'INVALID_MEDIA_SIGNATURE',
            message: 'ไฟล์ไม่ถูกต้องหรือไม่ตรงกับนามสกุลไฟล์',
          });
          return;
        }

        const headerName =
          typeof req.headers['x-file-name'] === 'string'
            ? decodeURIComponent(req.headers['x-file-name'])
            : 'fan-media';

        const filenameSpam = detectTextSpamOrAdultKeyword(headerName);
        if (filenameSpam) {
          res.status(422).json({
            error: 'MODERATION_REJECTED',
            message: filenameSpam,
          });
          return;
        }

        // SHA-256 duplicate pre-check across community uploads
        const modPrecheck = await readModerationFile(moderationFile);
        const sha256 = crypto.createHash('sha256').update(req.body).digest('hex');
        if (modPrecheck.recentHashes.some((entry) => entry.hash === sha256)) {
          res.status(422).json({
            error: 'SPAM_DUPLICATE_FILE',
            message: 'ไฟล์นี้ถูกอัปโหลดแล้ว กรุณาหลีกเลี่ยงการอัปโหลดซ้ำเพื่อป้องกันสแปม',
          });
          return;
        }

        // Multimodal NSFW / Adult & Spam check via Gemini when GEMINI_API_KEY is configured
        const modCheck = await runGeminiModeration({
          mediaBuffer: req.body,
          mimeType: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime,
          textSummary: `Uploaded filename: ${headerName} by member ${req.memberUser!.displayName}`,
        });
        if (!modCheck.ok) {
          res.status(modCheck.status).json({
            error: modCheck.error,
            message: modCheck.message,
          });
          return;
        }

        const now = Date.now();
        const isUniqueWrite = await withFileLock(moderationFile, async () => {
          const latestMod = await readModerationFile(moderationFile, { bypassCache: true });
          if (latestMod.recentHashes.some((entry) => entry.hash === sha256)) {
            return false;
          }
          latestMod.recentHashes = [
            { hash: sha256, memberId, uploadedAt: now },
            ...latestMod.recentHashes,
          ].slice(0, 300);
          await writeJsonAtomic(moderationFile, latestMod);
          return true;
        });
        if (!isUniqueWrite) {
          res.status(422).json({
            error: 'SPAM_DUPLICATE_FILE',
            message: 'ไฟล์นี้ถูกอัปโหลดแล้ว กรุณาหลีกเลี่ยงการอัปโหลดซ้ำเพื่อป้องกันสแปม',
          });
          return;
        }

        const safeBase = sanitizeBaseName(headerName);
        const uniqueSuffix = crypto.randomBytes(5).toString('hex');
        const filename = `${now}-${safeBase}-${uniqueSuffix}.${mediaSpec.ext}`;
        const finalBuffer =
          mediaSpec.kind === 'video'
            ? await remuxMp4FastStart(req.body, mediaSpec.ext)
            : req.body;
        const uploadMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
        const persisted = await persistUploadedMedia(
          `fan-gallery/${filename}`,
          finalBuffer,
          uploadMime,
          { category: 'fan-gallery', uploadedBy: memberId }
        );

        res.json({
          url: persisted.url,
          objectKey: persisted.objectKey,
          storage: persisted.storage,
          mediaKind: mediaSpec.kind,
          size: finalBuffer.length,
          aiModerated: modCheck.aiModerated,
        });
      } catch {
        res.status(500).json({
          error: 'FAN_UPLOAD_FAILED',
          message: 'ไม่สามารถอัปโหลดสื่อได้ กรุณาลองใหม่อีกครั้ง',
        });
      }
    }
  );

  // Member-Verified Gallery Entry Submission (Only Image / Video categories + Spam & NSFW text check)
  app.post('/backend/gallery/items', requireMemberSession, async (req: MemberRequest, res: Response) => {
    if (!FEATURE_FLAGS.galleryEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'คลังภาพ Gallery ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const clientIp = req.ip || 'unknown';
      const member = req.memberUser!;
      if (!checkFanUploadRateLimit(`post:${member.id}:${clientIp}`, 12, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งข้อมูลบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ error: 'INVALID_BODY', message: 'ข้อมูลไม่ถูกต้อง' });
        return;
      }

      const title = sanitizeFanText(body.title, 120);
      const caption = sanitizeFanText(body.caption, 280);
      const relatedArtist = sanitizeFanText(body.relatedArtist, 80) || 'DICE';
      const sourceCredit = sanitizeFanText(body.sourceCredit, 80) || member.displayName;
      const rawImageUrl = typeof body.image === 'string' ? body.image.trim() : '';
      const rawTags = Array.isArray(body.tags)
        ? body.tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => sanitizeFanText(t, 40))
            .filter(Boolean)
            .slice(0, 8)
        : [];

      const rawMediaItems = Array.isArray(body.mediaItems) ? body.mediaItems : [];
      const candidateUrls: string[] = [];
      for (const entry of rawMediaItems) {
        if (typeof entry === 'string') {
          candidateUrls.push(entry.trim());
        } else if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).url === 'string') {
          candidateUrls.push(String((entry as Record<string, unknown>).url).trim());
        }
      }
      if (candidateUrls.length === 0 && rawImageUrl) {
        candidateUrls.push(rawImageUrl);
      }

      const seenUrls = new Set<string>();
      const normalizedMediaItems: Array<{ url: string; mediaKind: 'image' | 'video' }> = [];
      for (const url of candidateUrls) {
        if (!url || seenUrls.has(url)) continue;
        const localKey = extractLocalUploadKeyFromUrl(url);
        if (!localKey || !localKey.startsWith('fan-gallery/')) {
          res.status(400).json({
            error: 'INVALID_MEDIA_URL',
            message: 'กรุณาอัปโหลดไฟล์รูปภาพหรือวิดีโอก่อนบันทึก',
          });
          return;
        }
        seenUrls.add(url);
        const isVid = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(url);
        normalizedMediaItems.push({
          url,
          mediaKind: isVid ? 'video' : 'image',
        });
      }

      if (normalizedMediaItems.length === 0) {
        res.status(400).json({
          error: 'INVALID_MEDIA_URL',
          message: 'กรุณาอัปโหลดไฟล์รูปภาพหรือวิดีโออย่างน้อย 1 รายการ',
        });
        return;
      }

      const imageCount = normalizedMediaItems.filter((m) => m.mediaKind === 'image').length;
      const videoCount = normalizedMediaItems.filter((m) => m.mediaKind === 'video').length;
      if (imageCount > 10) {
        res.status(400).json({
          error: 'TOO_MANY_IMAGES',
          message: 'สามารถลงรูปภาพได้ไม่เกิน 10 รูปต่อโพสต์',
        });
        return;
      }
      if (videoCount > 5) {
        res.status(400).json({
          error: 'TOO_MANY_VIDEOS',
          message: 'สามารถลงวิดีโอได้ไม่เกิน 5 คลิปต่อโพสต์',
        });
        return;
      }

      if (!title) {
        res.status(400).json({ error: 'MISSING_TITLE', message: 'กรุณากรอกชื่อรายการ' });
        return;
      }

      const combinedText = `${title} ${caption} ${sourceCredit} ${rawTags.join(' ')}`;
      const textSpamReason = detectTextSpamOrAdultKeyword(combinedText);
      if (textSpamReason) {
        res.status(422).json({
          error: 'MODERATION_SPAM_REJECTED',
          message: textSpamReason,
        });
        return;
      }

      const now = Date.now();
      const postModPre = await readModerationFile(moderationFile);
      const lastPostAtPre = postModPre.lastUploadByMember[member.id] ?? 0;
      if (now - lastPostAtPre < 8000) {
        res.status(429).json({
          error: 'UPLOAD_COOLDOWN',
          message: 'กรุณารออย่างน้อย 8 วินาทีก่อนสร้างโพสต์ถัดไป เพื่อป้องกันสแปม',
        });
        return;
      }
      const recentTitlesPre = (postModPre.recentTitlesByMember[member.id] ?? []).filter(
        (t) => now - t.at < 30 * 60 * 1000
      );
      if (recentTitlesPre.some((t) => t.title.toLowerCase() === title.toLowerCase())) {
        res.status(422).json({
          error: 'SPAM_DUPLICATE_TITLE',
          message: 'คุณเพิ่งโพสต์หัวข้อนี้ไปแล้ว กรุณาไม่ส่งข้อความซ้ำ',
        });
        return;
      }

      const geminiTextCheck = await runGeminiModeration({
        textSummary: `Gallery title: "${title}", caption: "${caption}", credit: "${sourceCredit}", tags: "${rawTags.join(' ')}"`,
      });
      if (!geminiTextCheck.ok) {
        res.status(geminiTextCheck.status).json({
          error: geminiTextCheck.error,
          message: geminiTextCheck.message,
        });
        return;
      }

      const modGate = await withFileLock(moderationFile, async () => {
        const modState = await readModerationFile(moderationFile, { bypassCache: true });
        const checkAt = Date.now();
        const lastPostAt = modState.lastUploadByMember[member.id] ?? 0;
        if (checkAt - lastPostAt < 8000) {
          return 'cooldown' as const;
        }
        const recentTitles = (modState.recentTitlesByMember[member.id] ?? []).filter(
          (t) => checkAt - t.at < 30 * 60 * 1000
        );
        if (recentTitles.some((t) => t.title.toLowerCase() === title.toLowerCase())) {
          return 'duplicate_title' as const;
        }
        modState.lastUploadByMember[member.id] = checkAt;
        modState.recentTitlesByMember[member.id] = [{ title, at: checkAt }, ...recentTitles].slice(0, 15);
        await writeJsonAtomic(moderationFile, modState);
        return 'ok' as const;
      });

      if (modGate === 'cooldown') {
        res.status(429).json({
          error: 'UPLOAD_COOLDOWN',
          message: 'กรุณารออย่างน้อย 8 วินาทีก่อนสร้างโพสต์ถัดไป เพื่อป้องกันสแปม',
        });
        return;
      }
      if (modGate === 'duplicate_title') {
        res.status(422).json({
          error: 'SPAM_DUPLICATE_TITLE',
          message: 'คุณเพิ่งโพสต์หัวข้อนี้ไปแล้ว กรุณาไม่ส่งข้อความซ้ำ',
        });
        return;
      }

      const mediaKind: 'image' | 'video' =
        imageCount === 0 && videoCount > 0 ? 'video' : 'image';
      const albumId = mediaKind === 'video' ? 'alb-video' : 'alb-image';
      const albumTitle = mediaKind === 'video' ? 'Video' : 'Image';
      const coverUrl = normalizedMediaItems[0].url;
      const countSummary =
        normalizedMediaItems.length > 1
          ? ` · ${[
              imageCount > 0 ? `${imageCount} รูป` : '',
              videoCount > 0 ? `${videoCount} คลิป` : '',
            ]
              .filter(Boolean)
              .join(' / ')}`
          : '';

      const newItem = {
        id: `fan-gal-${now}-${crypto.randomBytes(3).toString('hex')}`,
        albumId,
        albumTitle,
        mediaKind,
        title,
        caption: caption || title,
        date: new Date(now).toLocaleDateString('th-TH', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        category: albumTitle,
        relatedArtist,
        tags: rawTags.length > 0 ? rawTags : ['#DICE_SONRAY'],
        image: coverUrl,
        mediaItems: normalizedMediaItems,
        aspectClass: 'wide' as const,
        sourceCredit,
        exifMeta: `Verified PRIZE · ${member.displayName}${countSummary}`,
        isFanUpload: true,
        uploadedById: member.id,
        uploadedByName: member.displayName,
        uploadedByAvatar: member.avatarUrl || undefined,
        uploadedAt: now,
      };

      await withFileLock(cmsStateFile, async () => {
        const [current, backupFan] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache: true }),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
        ]);
        const existingFanItems = mergeFanGalleryArrays(current.fanGalleryItems, backupFan);
        const currentMeta =
          current._meta && typeof current._meta === 'object' && !Array.isArray(current._meta)
            ? { ...(current._meta as Record<string, number>) }
            : {};

        const nextFanItems = [newItem, ...existingFanItems];
        currentMeta.fanGalleryItems = now;

        const nextState: Record<string, unknown> = {
          ...current,
          fanGalleryItems: nextFanItems,
          _meta: currentMeta,
          _updatedAt: now,
        };

        await Promise.all([
          writeJsonAtomic(cmsStateFile, nextState),
          writeJsonAtomic(fanGalleryBackupFile, nextFanItems),
        ]);
      });

      res.status(201).json({ ok: true, item: newItem });
    } catch {
      res.status(500).json({
        error: 'FAN_SAVE_FAILED',
        message: 'ไม่สามารถบันทึกรายการลงคลังสื่อได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  const EDITOR_ALLOWED_CMS_KEYS = new Set(['todayUpdates', 'schedules', 'works']);

  // Protected Admin CMS sync endpoint
  app.put('/backend/admin/cms', requireAdminRole, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const incoming = req.body;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'Invalid CMS payload.' });
        return;
      }

      if (req.adminUser?.role === 'Editor') {
        const requestedAllowedKeys = Object.keys(incoming as Record<string, unknown>).filter((k) =>
          ALLOWED_CMS_KEYS.has(k)
        );
        const disallowed = requestedAllowedKeys.filter((k) => !EDITOR_ALLOWED_CMS_KEYS.has(k));
        if (disallowed.length > 0) {
          res.status(403).json({
            error: 'FORBIDDEN_EDITOR_SCOPE',
            message: 'สิทธิ์ระดับ Editor สามารถแก้ไขและบันทึกเฉพาะอัปเดต ตารางงาน และผลงานเท่านั้น',
          });
          return;
        }
      }

      const saveOutcome = await withFileLock(cmsStateFile, async () => {
        const [current, backupFan] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache: true }),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }),
        ]);
        const currentMeta =
          current._meta && typeof current._meta === 'object' && !Array.isArray(current._meta)
            ? { ...(current._meta as Record<string, number>) }
            : {};
        const nextState: Record<string, unknown> = { ...current };
        const now = Date.now();
        let updatedCount = 0;

        const previousFanList = mergeFanGalleryArrays(current.fanGalleryItems, backupFan);
        const removedUploadPaths: string[] = [];

        const updatedKeys: string[] = [];
        for (const [key, value] of Object.entries(incoming as Record<string, unknown>)) {
          if (!ALLOWED_CMS_KEYS.has(key)) continue;
          if (key === 'siteSettings' && value && typeof value === 'object' && !Array.isArray(value)) {
            nextState[key] = { ...(value as Record<string, unknown>), copyright: LOCKED_SITE_COPYRIGHT };
          } else if (key === 'fanGalleryItems') {
            // Admin edits/deletes of community PRIZE Share gallery items are authoritative
            const nextFan = Array.isArray(value)
              ? (value.filter((item) => item && typeof item === 'object') as Array<Record<string, unknown>>)
              : [];
            const keptIds = new Set(nextFan.map((item) => String(item.id || '')));
            for (const prev of previousFanList) {
              const prevId = String(prev.id || '');
              if (prevId && !keptIds.has(prevId)) {
                if (typeof prev.image === 'string') removedUploadPaths.push(prev.image);
                if (Array.isArray(prev.mediaItems)) {
                  for (const entry of prev.mediaItems) {
                    if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).url === 'string') {
                      removedUploadPaths.push(String((entry as Record<string, unknown>).url));
                    }
                  }
                }
              }
            }
            nextState[key] = nextFan;
          } else {
            nextState[key] = value;
          }
          const prevTs = typeof currentMeta[key] === 'number' && Number.isFinite(currentMeta[key]) ? currentMeta[key] : 0;
          // Monotonic server timestamp prevents browser clock skew between Render, AI Studio, and Hostinger
          currentMeta[key] = Math.max(now, prevTs + 1);
          updatedCount += 1;
          updatedKeys.push(key);
        }

        nextState._meta = currentMeta;
        nextState._updatedBy = req.adminUser?.email || 'admin';
        nextState._updatedAt = now;

        const cloudSynced = await writeJsonAtomic(cmsStateFile, nextState);
        if (cmsStateFile !== repoCmsStateFile) {
          void writeLocalJsonOnly(repoCmsStateFile, nextState).catch(() => {});
        }
        if ('fanGalleryItems' in nextState && Array.isArray(nextState.fanGalleryItems)) {
          await writeJsonAtomic(fanGalleryBackupFile, nextState.fanGalleryItems);
        }
        return { updatedCount, cloudSynced, now, currentMeta, removedUploadPaths, updatedKeys };
      });

      const { updatedCount, cloudSynced, now, currentMeta, removedUploadPaths, updatedKeys } = saveOutcome;

      await deleteManagedMediaUrls(
        removedUploadPaths.filter((relImg) => {
          const key = extractLocalUploadKeyFromUrl(relImg);
          return Boolean(key && key.startsWith('fan-gallery/'));
        })
      );

      if (updatedCount > 0) {
        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'admin',
          actorRole: req.adminUser?.role || 'Admin',
          action: 'cms.update',
          target: updatedKeys.join(', '),
          summary: `อัปเดตข้อมูล CMS (${updatedKeys.join(', ')})`,
        });
      }

      res.json({
        ok: true,
        updatedCount,
        cloudSynced,
        _updatedAt: now,
        _meta: currentMeta,
      });
    } catch {
      res.status(500).json({ error: 'CMS_SAVE_FAILED', message: 'ไม่สามารถบันทึกข้อมูล CMS ลงเซิร์ฟเวอร์ได้' });
    }
  });

  app.post('/backend/admin/cms/pull-sync', requireAdminRole, async (_req: AuthenticatedRequest, res: Response) => {
    const result = await pullLatestCmsFromUpstreams({ force: true });
    res.json(result);
  });

  // Public health & non-sensitive PocketBase configuration status
  app.get('/backend/admin/config-status', async (_req: Request, res: Response) => {
    const pb = getPocketBaseConfigSummary();

    const readStoredAdminKeyAuth = async (): Promise<StoredAdminKeyAuth | null> => {
      const stored = await readCloudBackedJson<Partial<StoredAdminKeyAuth> | null>(
        adminKeyAuthFile,
        null
      ).catch(() => null);
      if (
        stored &&
        typeof stored.salt === 'string' &&
        stored.salt.length > 0 &&
        typeof stored.hash === 'string' &&
        stored.hash.length > 0
      ) {
        return {
          version: 1,
          salt: stored.salt,
          hash: stored.hash,
          createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : Date.now(),
          updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : Date.now(),
        };
      }
      return null;
    };

    const getAdminKeyStatusSummary = async () => {
      const envConfigured = Boolean(getConfiguredEnvAdminKey());
      const stored = envConfigured ? null : await readStoredAdminKeyAuth();
      const claimed = Boolean(stored);
      const needsSetup = !envConfigured && !claimed;
      return {
        configured: !needsSetup,
        needsSetup,
        envConfigured,
        claimed,
      };
    };

    const keyStatus = await getAdminKeyStatusSummary();

    safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      configured: true,
      hasClientConfig: pb.configured,
      hasServerConfig: pb.configured,
      pocketbaseConfigured: pb.configured,
      pocketbaseBaseUrl: pb.baseUrl,
      pocketbaseApiUrl: pb.apiUrl,
      pocketbaseDashboardUrl: pb.dashboardUrl,
      cloudStorageEnabled: pb.configured,
      profilesAccessible: pb.configured,
      profilesErrorCode: pb.configured ? null : 'POCKETBASE_URL_NOT_SET',
      missingVars: pb.missingVars,
      adminKey: keyStatus,
      clientConfig: pb.configured
        ? {
            pocketbaseUrl: pb.baseUrl,
          }
        : null,
    });
  });

  const readStoredAdminKeyRecord = async (): Promise<StoredAdminKeyAuth | null> => {
    const stored = await readCloudBackedJson<Partial<StoredAdminKeyAuth> | null>(
      adminKeyAuthFile,
      null
    ).catch(() => null);
    if (
      stored &&
      typeof stored.salt === 'string' &&
      stored.salt.length > 0 &&
      typeof stored.hash === 'string' &&
      stored.hash.length > 0
    ) {
      return {
        version: 1,
        salt: stored.salt,
        hash: stored.hash,
        createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : Date.now(),
        updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : Date.now(),
      };
    }
    return null;
  };

  let adminKeySetupLock = false;

  app.get('/backend/admin/key-status', async (_req: Request, res: Response) => {
    const envConfigured = Boolean(getConfiguredEnvAdminKey());
    const stored = envConfigured ? null : await readStoredAdminKeyRecord();
    const claimed = Boolean(stored);
    const needsSetup = !envConfigured && !claimed;
    safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      configured: !needsSetup,
      needsSetup,
      envConfigured,
      claimed,
    });
  });

  app.post('/backend/admin/key-setup', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkFanUploadRateLimit(`admin-key-setup:${clientIp}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({
        error: 'TOO_MANY_REQUESTS',
        message: 'ดำเนินการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      });
      return;
    }

    if (adminKeySetupLock) {
      res.status(409).json({
        error: 'SETUP_IN_PROGRESS',
        message: 'กำลังตั้งค่า KEY ADMIN กรุณารอสักครู่',
      });
      return;
    }

    adminKeySetupLock = true;
    try {
      const envConfigured = Boolean(getConfiguredEnvAdminKey());
      const existing = envConfigured ? null : await readStoredAdminKeyRecord();
      if (envConfigured || existing) {
        res.status(409).json({
          error: 'ALREADY_CONFIGURED',
          message: 'KEY ADMIN ถูกตั้งค่าไว้แล้ว กรุณาเข้าสู่ระบบด้วย KEY ADMIN',
        });
        return;
      }

      const rawKey = typeof req.body?.adminKey === 'string' ? req.body.adminKey.trim() : '';
      if (rawKey.length < 8 || rawKey.length > 128) {
        res.status(400).json({
          error: 'INVALID_ADMIN_KEY_FORMAT',
          message: 'กรุณากำหนด KEY ADMIN ความยาว 8–128 ตัวอักษร',
        });
        return;
      }

      const { salt, hash } = await hashAdminKeyWithSalt(rawKey);
      const now = Date.now();
      const record: StoredAdminKeyAuth = {
        version: 1,
        salt,
        hash,
        createdAt: now,
        updatedAt: now,
      };
      await writeJsonAtomic(adminKeyAuthFile, record, { backgroundCloudSync: true });

      const token = signAdminKeySessionToken();
      safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
      res.status(201).json({
        ok: true,
        token,
        user: {
          id: 'admin-key',
          email: 'admin@prizefordice.com',
          role: 'Super Admin',
          displayName: 'Admin Key',
          avatarUrl: null,
        },
      });
    } catch {
      res.status(500).json({
        error: 'ADMIN_KEY_SETUP_FAILED',
        message: 'ไม่สามารถบันทึก KEY ADMIN ได้ กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      adminKeySetupLock = false;
    }
  });

  app.post('/backend/admin/key-login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkFanUploadRateLimit(`admin-key-login:${clientIp}`, 15, 15 * 60 * 1000)) {
      res.status(429).json({
        error: 'TOO_MANY_REQUESTS',
        message: 'กรอก KEY ADMIN ผิดบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      });
      return;
    }

    const rawKey = typeof req.body?.adminKey === 'string' ? req.body.adminKey.trim() : '';
    if (!rawKey) {
      res.status(400).json({
        error: 'MISSING_ADMIN_KEY',
        message: 'กรุณากรอก KEY ADMIN',
      });
      return;
    }

    const envConfigured = Boolean(getConfiguredEnvAdminKey());
    if (envConfigured) {
      if (!verifyEnvAdminKey(rawKey)) {
        res.status(401).json({
          error: 'INVALID_ADMIN_KEY',
          message: 'KEY ADMIN ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
        });
        return;
      }
    } else {
      const stored = await readStoredAdminKeyRecord();
      if (!stored) {
        res.status(409).json({
          error: 'ADMIN_KEY_NOT_SET',
          needsSetup: true,
          message: 'ยังไม่ได้ตั้งค่า KEY ADMIN กรุณากำหนด KEY ADMIN ก่อนใช้งาน',
        });
        return;
      }
      const ok = await verifyAdminKeyAgainstHash(rawKey, stored.salt, stored.hash);
      if (!ok) {
        res.status(401).json({
          error: 'INVALID_ADMIN_KEY',
          message: 'KEY ADMIN ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
        });
        return;
      }
    }

    const token = signAdminKeySessionToken();
    safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      ok: true,
      token,
      user: {
        id: 'admin-key',
        email: 'admin@prizefordice.com',
        role: 'Super Admin',
        displayName: 'Admin Key',
        avatarUrl: null,
      },
    });
  });

  app.post('/backend/admin/staff-login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkFanUploadRateLimit(`admin-staff-login:${clientIp}`, 20, 15 * 60 * 1000)) {
      res.status(429).json({
        error: 'TOO_MANY_REQUESTS',
        message: 'ลองเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      });
      return;
    }

    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier || !password) {
      res.status(400).json({
        error: 'MISSING_CREDENTIALS',
        message: 'กรุณากรอกชื่อผู้ใช้ (หรืออีเมล) และรหัสผ่านให้ครบถ้วน',
      });
      return;
    }

    try {
      const accounts = await readAdminStaffAccounts({ bypassCache: true });
      const matched = accounts.find(
        (acc) =>
          acc.username.toLowerCase() === identifier ||
          (acc.email && acc.email.toLowerCase() === identifier)
      );
      if (!matched) {
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
        });
        return;
      }
      if (matched.isActive === false) {
        res.status(403).json({
          error: 'STAFF_DISABLED',
          message: 'บัญชีทีมงานนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อ Super Admin',
        });
        return;
      }
      const verified = await verifyAdminKeyAgainstHash(password, matched.salt, matched.passwordHash);
      if (!verified) {
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
        });
        return;
      }

      const role = normalizeAdminRole(matched.role) || 'Editor';
      const adminUser: VerifiedAdminUser = {
        id: matched.id,
        email: matched.email || `${matched.username}@staff.prizefordice.com`,
        role,
        displayName: matched.displayName || matched.username,
        avatarUrl: null,
      };
      const token = signAdminSessionToken(adminUser);

      void withFileLock(adminStaffFile, async () => {
        const latest = await readAdminStaffAccounts({ bypassCache: true });
        const nowTs = Date.now();
        await writeJsonAtomic(adminStaffFile, {
          accounts: latest.map((acc) =>
            acc.id === matched.id ? { ...acc, lastLoginAt: nowTs } : acc
          ),
        });
      }).catch(() => {});

      safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ ok: true, token, user: adminUser });
    } catch {
      res.status(500).json({
        error: 'STAFF_LOGIN_ERROR',
        message: 'เกิดข้อผิดพลาดระหว่างเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.get(
    '/backend/admin/staff',
    requireAdminRole,
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const accounts = await readAdminStaffAccounts({ bypassCache: true });
        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.json({ ok: true, accounts: accounts.map(sanitizeStaffRow) });
      } catch {
        res.status(500).json({ error: 'STAFF_LIST_ERROR', message: 'ไม่สามารถโหลดรายชื่อบัญชีทีมงานได้' });
      }
    }
  );

  app.post(
    '/backend/admin/staff',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const username =
        typeof req.body?.username === 'string'
          ? req.body.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')
          : '';
      const displayName = sanitizeFanText(req.body?.displayName, 80);
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const role = normalizeAdminRole(req.body?.role) || 'Editor';

      if (!username || username.length < 3) {
        res.status(400).json({
          error: 'INVALID_USERNAME',
          message: 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร (a-z, 0-9, ., _, -)',
        });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
        });
        return;
      }

      try {
        const { salt, hash } = await hashAdminKeyWithSalt(password);
        const now = Date.now();
        const outcome = await withFileLock(adminStaffFile, async () => {
          const accounts = await readAdminStaffAccounts({ bypassCache: true });
          const exists = accounts.some(
            (a) =>
              a.username.toLowerCase() === username ||
              (email && a.email && a.email.toLowerCase() === email)
          );
          if (exists) return { conflict: true as const };

          const created: StoredAdminStaffAccount = {
            id: `staff-${crypto.randomBytes(6).toString('hex')}`,
            username,
            displayName: displayName || username,
            email: email || `${username}@staff.prizefordice.com`,
            role,
            passwordHash: hash,
            salt,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          };
          await writeJsonAtomic(adminStaffFile, { accounts: [created, ...accounts] });
          return { conflict: false as const, created };
        });

        if (outcome.conflict) {
          res.status(409).json({
            error: 'DUPLICATE_STAFF',
            message: 'ชื่อผู้ใช้หรืออีเมลนี้มีอยู่ในระบบแล้ว',
          });
          return;
        }

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'staff.create',
          target: outcome.created.username,
          summary: `สร้างบัญชีทีมงาน ${outcome.created.displayName} (@${outcome.created.username}) สิทธิ์ ${outcome.created.role}`,
        });

        res.json({ ok: true, account: sanitizeStaffRow(outcome.created) });
      } catch {
        res.status(500).json({ error: 'STAFF_CREATE_ERROR', message: 'ไม่สามารถสร้างบัญชีทีมงานได้' });
      }
    }
  );

  app.patch(
    '/backend/admin/staff/:staffId',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const staffId = typeof req.params.staffId === 'string' ? req.params.staffId.trim() : '';
      if (!staffId) {
        res.status(400).json({ error: 'INVALID_STAFF_ID', message: 'รหัสบัญชีไม่ถูกต้อง' });
        return;
      }

      const nextRoleRaw = req.body?.role;
      const nextRole = nextRoleRaw !== undefined ? normalizeAdminRole(nextRoleRaw) : undefined;
      if (nextRoleRaw !== undefined && !nextRole) {
        res.status(400).json({ error: 'INVALID_ROLE', message: 'สิทธิ์ที่เลือกไม่ถูกต้อง' });
        return;
      }
      const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      if (nextPassword && nextPassword.length < 6) {
        res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร',
        });
        return;
      }

      try {
        const hashedNew = nextPassword ? await hashAdminKeyWithSalt(nextPassword) : null;
        const now = Date.now();
        const outcome = await withFileLock(adminStaffFile, async () => {
          const accounts = await readAdminStaffAccounts({ bypassCache: true });
          const target = accounts.find((a) => a.id === staffId);
          if (!target) return { notFound: true as const };

          const updated: StoredAdminStaffAccount = {
            ...target,
            displayName:
              typeof req.body?.displayName === 'string' && sanitizeFanText(req.body.displayName, 80)
                ? sanitizeFanText(req.body.displayName, 80)
                : target.displayName,
            email:
              typeof req.body?.email === 'string' && req.body.email.trim()
                ? req.body.email.trim().toLowerCase().slice(0, 120)
                : target.email,
            role: nextRole ?? target.role,
            isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : target.isActive,
            passwordHash: hashedNew ? hashedNew.hash : target.passwordHash,
            salt: hashedNew ? hashedNew.salt : target.salt,
            updatedAt: now,
          };
          await writeJsonAtomic(adminStaffFile, {
            accounts: accounts.map((a) => (a.id === staffId ? updated : a)),
          });
          return { notFound: false as const, updated };
        });

        if (outcome.notFound) {
          res.status(404).json({ error: 'STAFF_NOT_FOUND', message: 'ไม่พบบัญชีทีมงานนี้' });
          return;
        }

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'staff.update',
          target: outcome.updated.username,
          summary: `อัปเดตบัญชีทีมงาน @${outcome.updated.username} (สิทธิ์: ${outcome.updated.role}, สถานะ: ${outcome.updated.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'})`,
        });

        res.json({ ok: true, account: sanitizeStaffRow(outcome.updated) });
      } catch {
        res.status(500).json({ error: 'STAFF_UPDATE_ERROR', message: 'ไม่สามารถอัปเดตบัญชีทีมงานได้' });
      }
    }
  );

  app.delete(
    '/backend/admin/staff/:staffId',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const staffId = typeof req.params.staffId === 'string' ? req.params.staffId.trim() : '';
      if (!staffId || req.adminUser?.id === staffId) {
        res.status(400).json({
          error: 'CANNOT_DELETE_STAFF',
          message: 'ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้',
        });
        return;
      }

      try {
        const outcome = await withFileLock(adminStaffFile, async () => {
          const accounts = await readAdminStaffAccounts({ bypassCache: true });
          const target = accounts.find((a) => a.id === staffId);
          if (!target) return { notFound: true as const };
          await writeJsonAtomic(adminStaffFile, {
            accounts: accounts.filter((a) => a.id !== staffId),
          });
          return { notFound: false as const, target };
        });

        if (outcome.notFound) {
          res.status(404).json({ error: 'STAFF_NOT_FOUND', message: 'ไม่พบบัญชีทีมงานนี้' });
          return;
        }

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'staff.delete',
          target: outcome.target.username,
          summary: `ลบบัญชีทีมงาน @${outcome.target.username}`,
        });

        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'STAFF_DELETE_ERROR', message: 'ไม่สามารถลบบัญชีทีมงานได้' });
      }
    }
  );

  app.post('/backend/admin/key-change', requireAdminRole, async (req: AuthenticatedRequest, res: Response) => {
    if (getConfiguredEnvAdminKey()) {
      res.status(400).json({
        error: 'ENV_KEY_CONTROLLED',
        message: 'ระบบใช้ ADMIN_ACCESS_KEY จาก Environment Secrets อยู่ จึงไม่สามารถแก้ไขจากหน้าเว็บได้',
      });
      return;
    }

    const currentKey = typeof req.body?.currentKey === 'string' ? req.body.currentKey.trim() : '';
    const newKey = typeof req.body?.newKey === 'string' ? req.body.newKey.trim() : '';
    if (newKey.length < 4 || newKey.length > 128) {
      res.status(400).json({
        error: 'INVALID_ADMIN_KEY_FORMAT',
        message: 'กรุณากำหนด KEY ADMIN ใหม่ความยาว 4–128 ตัวอักษร',
      });
      return;
    }

    const existing = await readStoredAdminKeyRecord();
    if (existing) {
      const ok = await verifyAdminKeyAgainstHash(currentKey, existing.salt, existing.hash);
      if (!ok) {
        res.status(401).json({
          error: 'INVALID_CURRENT_KEY',
          message: 'KEY ADMIN ปัจจุบันไม่ถูกต้อง',
        });
        return;
      }
    }

    const { salt, hash } = await hashAdminKeyWithSalt(newKey);
    const now = Date.now();
    await writeJsonAtomic(
      adminKeyAuthFile,
      {
        version: 1,
        salt,
        hash,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      } satisfies StoredAdminKeyAuth,
      { backgroundCloudSync: true }
    );

    const token = signAdminKeySessionToken();
    safeSetHeader(res, 'Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ ok: true, token });
  });

  app.post('/backend/admin/key-logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      revokeAdminKeySessionToken(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // Protected endpoint verifying Admin Key session or PocketBase Admin token
  app.get('/backend/admin/session', requireAdminRole, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      authorized: true,
      user: req.adminUser,
    });
  });

  // List all uploaded media files from the repository (/public/uploads) + /data/uploads backup
  app.get('/backend/admin/uploads', requireAdminRole, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const byKey = new Map<
        string,
        {
          url: string;
          key: string;
          label: string;
          type: 'image' | 'video' | 'audio';
          size: number;
          storage: 'repo';
          mtimeMs: number;
        }
      >();

      const scanUploadDir = async (baseDir: string, subRel = '') => {
        const targetDir = subRel ? path.join(baseDir, subRel) : baseDir;
        const entries = await fs.readdir(targetDir, { withFileTypes: true }).catch(() => []);
        for (const ent of entries) {
          const relPath = subRel ? `${subRel}/${ent.name}` : ent.name;
          if (ent.isDirectory()) {
            if (relPath === 'fan-avatars' || relPath.startsWith('fan-avatars/')) continue;
            await scanUploadDir(baseDir, relPath);
            continue;
          }
          if (!ent.isFile()) continue;
          const safeKey = normalizeSafeMediaObjectKey(relPath);
          if (!safeKey || byKey.has(safeKey)) continue;
          const stat = await fs.stat(path.join(baseDir, safeKey)).catch(() => null);
          byKey.set(safeKey, {
            url: `/uploads/${safeKey}`,
            key: safeKey,
            label: ent.name.replace(/^\d+-/, ''),
            type: detectMediaTypeFromKeyOrMime(safeKey),
            size: stat?.size ?? 0,
            storage: 'repo',
            mtimeMs: stat?.mtimeMs ?? 0,
          });
        }
      };

      await scanUploadDir(uploadsDir);
      await scanUploadDir(dataUploadsDir);

      const files = Array.from(byKey.values()).sort((a, b) => b.mtimeMs - a.mtimeMs);
      res.json({
        ok: true,
        storage: 'repo',
        files,
      });
    } catch {
      res.json({ ok: true, storage: 'repo', files: [] });
    }
  });

  // Delete an uploaded admin media object from local repo disk + metadata
  const handleAdminDeleteMedia = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const rawKey =
        typeof body.key === 'string'
          ? body.key
          : typeof body.objectKey === 'string'
            ? body.objectKey
            : typeof req.query.key === 'string'
              ? req.query.key
              : '';
      const rawUrl =
        typeof body.url === 'string'
          ? body.url
          : typeof req.query.url === 'string'
            ? req.query.url
            : '';

      const objectKey =
        (rawKey ? normalizeSafeMediaObjectKey(rawKey) : null) ||
        (rawUrl ? extractLocalUploadKeyFromUrl(rawUrl) : null);

      if (!objectKey) {
        res.status(400).json({
          error: 'INVALID_MEDIA_TARGET',
          message: 'ไม่พบ Object Key หรือ URL ของไฟล์ที่ต้องการลบ',
        });
        return;
      }

      await deleteManagedMediaUrls([`/uploads/${objectKey}`]);

      void appendAdminAuditLog({
        actorId: req.adminUser?.id || '',
        actorEmail: req.adminUser?.email || 'admin',
        actorRole: req.adminUser?.role || 'Admin',
        action: 'media.delete',
        target: objectKey,
        summary: `ลบไฟล์สื่อใน Repo (${objectKey})`,
      });

      res.json({ ok: true, deletedKey: objectKey });
    } catch {
      res.status(500).json({
        error: 'MEDIA_DELETE_FAILED',
        message: 'ไม่สามารถลบไฟล์สื่อได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  };
  app.delete('/backend/admin/uploads', requireAdminRole, handleAdminDeleteMedia);

  // Protected direct image upload endpoint (WebP/PNG/JPG/GIF/AVIF/SVG only; video uploads disabled)
  app.post(
    '/backend/admin/upload',
    requireAdminRole,
    express.raw({
      type: [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/gif',
        'image/avif',
        'image/svg+xml',
        'application/octet-stream',
      ],
      limit: '10mb',
    }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        req.setTimeout?.(0);
        const headerName =
          typeof req.headers['x-file-name'] === 'string'
            ? decodeURIComponent(req.headers['x-file-name'])
            : 'upload';
        let rawMime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        if (!ALLOWED_UPLOAD_MIME_EXT[rawMime]) {
          const extMatch = headerName.toLowerCase().match(/\.([a-z0-9]+)$/);
          const fallbackMime = extMatch?.[1] ? EXT_FALLBACK_MIME[extMatch[1]] : undefined;
          if (fallbackMime) {
            rawMime = fallbackMime;
          }
        }
        const ext = ALLOWED_UPLOAD_MIME_EXT[rawMime];
        if (!ext) {
          res.status(400).json({
            error: 'UNSUPPORTED_MEDIA_TYPE',
            message: 'รองรับเฉพาะไฟล์รูปภาพเท่านั้น (WebP, PNG, JPG, GIF, AVIF, SVG) — ไม่รองรับไฟล์วิดีโอ',
          });
          return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({
            error: 'EMPTY_FILE',
            message: 'ไม่พบข้อมูลไฟล์ที่อัปโหลด',
          });
          return;
        }

        if (req.body.length > MEDIA_MAX_BYTES) {
          res.status(400).json({
            error: 'FILE_TOO_LARGE',
            message: 'ขนาดรูปภาพต้องไม่เกิน 10 MB',
          });
          return;
        }

        if (['png', 'jpg', 'webp'].includes(ext) && !matchesMediaMagicBytes(req.body, ext)) {
          res.status(400).json({
            error: 'INVALID_MEDIA_SIGNATURE',
            message: 'ไฟล์รูปภาพไม่ถูกต้องหรือไม่ตรงกับนามสกุลไฟล์',
          });
          return;
        }

        let finalBuffer: Buffer = req.body;
        if (ext === 'svg') {
          const rawSvg = req.body.toString('utf8');
          if (!/<svg[\s>]/i.test(rawSvg)) {
            res.status(400).json({
              error: 'INVALID_SVG',
              message: 'ไฟล์ SVG ไม่ถูกต้อง',
            });
            return;
          }
          const cleanedSvg = rawSvg
            .replace(/<script[\s\S]*?<\/script>/gi, '')
            .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
            .replace(/<(iframe|object|embed|meta)[^>]*>[\s\S]*?<\/\1>/gi, '')
            .replace(/<(iframe|object|embed|meta)[^>]*\/?>/gi, '')
            .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
            .replace(/javascript:/gi, '');
          finalBuffer = Buffer.from(cleanedSvg, 'utf8');
        }

        const safeBase = sanitizeBaseName(headerName);
        const uniqueSuffix = crypto.randomBytes(4).toString('hex');
        const filename = `${Date.now()}-${safeBase}-${uniqueSuffix}.${ext}`;

        const persisted = await persistUploadedMedia(filename, finalBuffer, rawMime, {
          category: 'admin',
          uploadedBy: req.adminUser?.id || req.adminUser?.email || null,
        });

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'admin',
          actorRole: req.adminUser?.role || 'Admin',
          action: 'media.upload',
          target: persisted.objectKey,
          summary: `อัปโหลดรูปภาพผ่าน Admin (${persisted.objectKey} · ${persisted.storage})`,
        });

        res.json({
          ok: true,
          url: persisted.url,
          objectKey: persisted.objectKey,
          publicUrl: persisted.publicUrl,
          mediaType: 'image',
          size: finalBuffer.length,
          storage: persisted.storage,
        });
      } catch {
        res.status(500).json({
          error: 'UPLOAD_FAILED',
          message: 'เกิดข้อผิดพลาดในการบันทึกไฟล์ กรุณาลองใหม่อีกครั้ง',
        });
      }
    }
  );

  interface SiteAnalyticsStore {
    totalPageviews: number;
    daily: Record<string, number>;
    paths: Record<string, number>;
    updatedAt: number;
  }

  let analyticsMemoryStore: SiteAnalyticsStore | null = null;
  let analyticsSaveTimer: ReturnType<typeof setTimeout> | null = null;

  const getBangkokTodayIso = (): string =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

  const readAnalyticsStore = async (): Promise<SiteAnalyticsStore> => {
    if (analyticsMemoryStore) return analyticsMemoryStore;
    const raw = await readCloudBackedJson<Partial<SiteAnalyticsStore>>(analyticsFile, {
      totalPageviews: 0,
      daily: {},
      paths: {},
      updatedAt: Date.now(),
    });
    const daily: Record<string, number> = {};
    if (raw?.daily && typeof raw.daily === 'object' && !Array.isArray(raw.daily)) {
      for (const [k, v] of Object.entries(raw.daily)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          daily[k] = Math.floor(v);
        }
      }
    }
    const paths: Record<string, number> = {};
    if (raw?.paths && typeof raw.paths === 'object' && !Array.isArray(raw.paths)) {
      for (const [k, v] of Object.entries(raw.paths)) {
        if (
          k.startsWith('/') &&
          k.length <= 120 &&
          !FORBIDDEN_MAP_KEYS.has(k) &&
          typeof v === 'number' &&
          Number.isFinite(v) &&
          v >= 0
        ) {
          paths[k] = Math.floor(v);
        }
      }
    }
    analyticsMemoryStore = {
      totalPageviews:
        typeof raw?.totalPageviews === 'number' && Number.isFinite(raw.totalPageviews) && raw.totalPageviews >= 0
          ? Math.floor(raw.totalPageviews)
          : 0,
      daily,
      paths,
      updatedAt: typeof raw?.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    };
    return analyticsMemoryStore;
  };

  const scheduleAnalyticsPersist = () => {
    if (analyticsSaveTimer) return;
    analyticsSaveTimer = setTimeout(() => {
      analyticsSaveTimer = null;
      if (!analyticsMemoryStore) return;
      void writeJsonAtomic(analyticsFile, analyticsMemoryStore, {
        skipRelay: true,
        backgroundCloudSync: true,
      }).catch(() => {});
    }, 3500);
    analyticsSaveTimer.unref();
  };

  const computeServerMetricsSummary = async () => {
    const [cmsState, fanBackup, galaxyRaw, contactRaw, analytics] = await Promise.all([
      readCmsStateFile(cmsStateFile).catch(() => ({} as Record<string, unknown>)),
      FEATURE_FLAGS.galleryEnabled
        ? readFanGalleryBackup(fanGalleryBackupFile).catch(() => [])
        : Promise.resolve([]),
      FEATURE_FLAGS.littleGalaxyEnabled
        ? readCloudBackedJson<{ messages?: unknown[] }>(galaxyFile, { messages: [] }).catch(() => ({
            messages: [],
          }))
        : Promise.resolve({ messages: [] }),
      readCloudBackedJson<{ messages?: Array<{ status?: string }> }>(contactMessagesFile, {
        messages: [],
      }).catch(() => ({ messages: [] })),
      readAnalyticsStore().catch(
        (): SiteAnalyticsStore => ({
          totalPageviews: 0,
          daily: {},
          paths: {},
          updatedAt: Date.now(),
        })
      ),
    ]);

    const newsList = Array.isArray(cmsState.news)
      ? (cmsState.news as Array<Record<string, unknown>>)
      : (defaultNewsItems as unknown as Array<Record<string, unknown>>);
    const scheduleList = Array.isArray(cmsState.schedules)
      ? (cmsState.schedules as Array<Record<string, unknown>>)
      : (defaultSchedules as unknown as Array<Record<string, unknown>>);
    const worksList = Array.isArray(cmsState.works)
      ? (cmsState.works as Array<Record<string, unknown>>)
      : (defaultWorkItems as unknown as Array<Record<string, unknown>>);
    const officialGalleryList = Array.isArray(cmsState.galleryItems)
      ? (cmsState.galleryItems as Array<Record<string, unknown>>)
      : (defaultGalleryItems as unknown as Array<Record<string, unknown>>);
    const fanGalleryList = mergeFanGalleryArrays(cmsState.fanGalleryItems, fanBackup);
    const artistList = Array.isArray(cmsState.artists)
      ? (cmsState.artists as Array<Record<string, unknown>>)
      : (defaultArtistMembers as unknown as Array<Record<string, unknown>>);
    const faqsList = Array.isArray(cmsState.faqs)
      ? (cmsState.faqs as Array<Record<string, unknown>>)
      : (defaultFaqs as unknown as Array<Record<string, unknown>>);
    const todayUpdatesList = Array.isArray(cmsState.todayUpdates)
      ? (cmsState.todayUpdates as Array<Record<string, unknown>>)
      : [];

    const publishedNews = newsList.filter((n) => n?.status !== 'draft' && n?.status !== 'hidden').length;
    const draftNews = newsList.length - publishedNews;

    const todayIso = getBangkokTodayIso();
    let upcomingEvents = 0;
    let pastEvents = 0;
    for (const ev of scheduleList) {
      const endOrDate =
        typeof ev?.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ev.endDate)
          ? ev.endDate
          : typeof ev?.date === 'string'
            ? ev.date
            : '';
      if (endOrDate && endOrDate < todayIso) {
        pastEvents += 1;
      } else {
        upcomingEvents += 1;
      }
    }

    const engBucket =
      cmsState.engagementMetrics &&
      typeof cmsState.engagementMetrics === 'object' &&
      !Array.isArray(cmsState.engagementMetrics)
        ? (cmsState.engagementMetrics as Record<string, Record<string, Record<string, unknown>>>)
        : {};

    let totalEngagementViews = 0;
    let totalEngagementLikes = 0;
    const sumEngagementScope = (
      items: Array<Record<string, unknown>>,
      scopeKey: 'news' | 'todayUpdates' | 'gallery'
    ) => {
      const scopeMap = engBucket[scopeKey] || {};
      for (const item of items) {
        const id = typeof item?.id === 'string' ? item.id : '';
        const entry = id && Object.hasOwn(scopeMap, id) ? scopeMap[id] : undefined;
        const v =
          typeof entry?.viewsCount === 'number'
            ? entry.viewsCount
            : typeof item?.viewsCount === 'number'
              ? item.viewsCount
              : 0;
        const l =
          typeof entry?.likesCount === 'number'
            ? entry.likesCount
            : typeof item?.likesCount === 'number'
              ? item.likesCount
              : 0;
        if (Number.isFinite(v) && v > 0) totalEngagementViews += v;
        if (Number.isFinite(l) && l > 0) totalEngagementLikes += l;
      }
    };
    sumEngagementScope(newsList, 'news');
    sumEngagementScope(todayUpdatesList, 'todayUpdates');
    sumEngagementScope([...officialGalleryList, ...fanGalleryList], 'gallery');

    const galaxyMessages = Array.isArray((galaxyRaw as { messages?: unknown[] })?.messages)
      ? (galaxyRaw as { messages: Array<Record<string, unknown>> }).messages
      : [];
    const galaxyReports = Array.isArray((galaxyRaw as { reports?: unknown[] })?.reports)
      ? (galaxyRaw as { reports: Array<Record<string, unknown>> }).reports
      : [];
    const openGalaxyReports = galaxyReports.filter((r) => r?.status === 'open').length;

    const contactMessages = Array.isArray(contactRaw?.messages) ? contactRaw.messages : [];
    const unreadContactMessages = contactMessages.filter((m) => m?.status === 'new').length;

    return {
      totalNews: newsList.length,
      publishedNews,
      draftNews,
      totalSchedules: scheduleList.length,
      upcomingEvents,
      pastEvents,
      totalWorks: worksList.length,
      totalGalleryImages: officialGalleryList.length + fanGalleryList.length,
      totalMembers: artistList.length,
      totalFaqs: faqsList.length,
      totalGalaxyStars: galaxyMessages.length,
      openGalaxyReports,
      totalContactMessages: contactMessages.length,
      unreadContactMessages,
      totalPageviews: analytics.totalPageviews,
      todayPageviews: analytics.daily[todayIso] || 0,
      totalEngagementViews,
      totalEngagementLikes,
    };
  };

  // Lightweight public pageview tracking (no PII, rate-limited)
  app.post('/backend/analytics/pageview', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`pv:${clientIp}`, 120, 60_000)) {
        res.status(200).json({ ok: true, throttled: true });
        return;
      }
      const rawPath = typeof req.body?.path === 'string' ? req.body.path.trim() : '/';
      const cleanPath = rawPath.split('?')[0].split('#')[0] || '/';
      if (
        !cleanPath.startsWith('/') ||
        cleanPath.length > 120 ||
        cleanPath.startsWith('/admin') ||
        cleanPath.startsWith('/api') ||
        isStaticFileLikePath(cleanPath)
      ) {
        res.status(200).json({ ok: true, ignored: true });
        return;
      }

      const store = await readAnalyticsStore();
      const todayIso = getBangkokTodayIso();
      store.totalPageviews += 1;
      store.daily[todayIso] = (store.daily[todayIso] || 0) + 1;
      const dailyKeys = Object.keys(store.daily).sort();
      if (dailyKeys.length > 45) {
        for (const oldKey of dailyKeys.slice(0, dailyKeys.length - 45)) {
          delete store.daily[oldKey];
        }
      }
      if (!FORBIDDEN_MAP_KEYS.has(cleanPath)) {
        if (Object.hasOwn(store.paths, cleanPath) || Object.keys(store.paths).length < 100) {
          store.paths[cleanPath] = (store.paths[cleanPath] || 0) + 1;
        }
      }
      store.updatedAt = Date.now();
      scheduleAnalyticsPersist();
      // Optional non-blocking batch mirror when MYSQL_ENABLED=true && MYSQL_ANALYTICS_ENABLED=true
      enqueueMysqlAnalyticsPageview(cleanPath, todayIso);
      res.status(200).json({ ok: true });
    } catch {
      res.status(200).json({ ok: false });
    }
  });

  // Public non-sensitive system diagnostics & content summary endpoint (/status)
  // Short-TTL coalesced cache prevents CPU/disk thrashing under traffic spikes.
  let cachedStatusPayload: { builtAt: number; payload: Record<string, unknown> } | null = null;
  let statusInFlight: Promise<Record<string, unknown>> | null = null;
  const STATUS_CACHE_TTL_MS = 5000;

  app.get('/backend/status', async (_req: Request, res: Response) => {
    try {
      const now = Date.now();
      if (cachedStatusPayload && now - cachedStatusPayload.builtAt < STATUS_CACHE_TTL_MS) {
        safeSetHeader(res, 'Cache-Control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=30');
        res.json(cachedStatusPayload.payload);
        return;
      }

      if (!statusInFlight) {
        statusInFlight = (async () => {
          const pbCfg = getPocketBaseConfigSummary();
          const mem = process.memoryUsage();
          const [metrics, cmsState] = await Promise.all([
            computeServerMetricsSummary(),
            readCmsStateFile(cmsStateFile).catch(() => ({} as Record<string, unknown>)),
          ]);
          const authReady =
            pbCfg.configured || Boolean(getConfiguredEnvAdminKey()) || existsSync(adminKeyAuthFile);
          const databaseReady = pbCfg.configured || existsSync(cmsStateFile);
          const status = authReady && databaseReady ? 'ok' : 'degraded';

          const noticesRaw = Array.isArray(cmsState.systemNotices)
            ? cmsState.systemNotices
            : defaultSystemNotices;
          const notices = noticesRaw.filter(
            (n) => n && typeof n === 'object' && (n as { isVisible?: boolean }).isVisible !== false
          );

          const changelogRaw = Array.isArray(cmsState.changelogEntries)
            ? cmsState.changelogEntries
            : defaultChangelogEntries;
          const changelog = changelogRaw.filter(
            (c) => c && typeof c === 'object' && (c as { isVisible?: boolean }).isVisible !== false
          );

          const payload: Record<string, unknown> = {
            status,
            checkedAt: new Date().toISOString(),
            uptimeSeconds: Math.round(process.uptime()),
            memoryMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
            pillars: {
              website: { status: 'operational', label: 'Website' },
              authentication: {
                status: authReady ? 'operational' : 'degraded',
                label: 'PocketBase Auth & Admin Session',
                configured: authReady,
              },
              database: {
                status: databaseReady ? 'operational' : 'degraded',
                label: 'PocketBase SQLite & File Storage',
                cloudSynced: pbCfg.configured,
              },
            },
            services: {
              webApi: { status: 'operational', label: 'Web API (/backend/*) & SSR' },
              cmsStore: {
                status: 'operational',
                label: 'Content Engine & Local Backup',
                fileExists: existsSync(cmsStateFile),
              },
              pocketbaseAuth: {
                status: pbCfg.configured ? 'operational' : 'degraded',
                label: 'PocketBase Auth',
                configured: pbCfg.configured,
              },
              pocketbaseDb: {
                status: pbCfg.configured ? 'operational' : 'degraded',
                label: 'PocketBase SQLite & File Storage',
                configured: pbCfg.configured,
              },
              searchAndSeo: {
                status: 'operational',
                label: 'Search, Sitemap & SEO',
              },
            },
            metrics: {
              totalNews: metrics.totalNews,
              totalSchedules: metrics.totalSchedules,
              totalWorks: metrics.totalWorks,
              totalGalleryItems: metrics.totalGalleryImages,
              totalMembers: metrics.totalMembers,
              totalFaqs: metrics.totalFaqs,
              totalGalaxyStars: metrics.totalGalaxyStars,
            },
            notices,
            changelog,
          };
          cachedStatusPayload = { builtAt: Date.now(), payload };
          return payload;
        })().finally(() => {
          statusInFlight = null;
        });
      }

      const payload = await statusInFlight;
      safeSetHeader(res, 'Cache-Control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=30');
      res.json(payload);
    } catch {
      res.status(500).json({
        status: 'degraded',
        checkedAt: new Date().toISOString(),
      });
    }
  });

  // Public Client Error Monitoring (rate-limited, non-blocking)
  app.post('/backend/client-errors', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkFanUploadRateLimit(`cerr:${clientIp}`, 15, 60_000)) {
        res.status(429).json({ ok: false, error: 'RATE_LIMITED' });
        return;
      }

      const rawMessage = sanitizeFanText(req.body?.message, 400);
      if (!rawMessage) {
        res.status(400).json({ ok: false, error: 'INVALID_ERROR_REPORT' });
        return;
      }

      const rawStack = sanitizeFanText(req.body?.stack, 1200) || undefined;
      const rawPath = sanitizeFanText(req.body?.path, 200) || '/';
      const rawSource = sanitizeFanText(req.body?.source, 80) || 'runtime';

      await appendClientError({
        message: rawMessage,
        stack: rawStack,
        path: rawPath.startsWith('/') ? rawPath : '/',
        source: rawSource,
      });

      res.status(201).json({ ok: true });
    } catch {
      res.status(500).json({ ok: false, error: 'ERROR_LOG_FAILED' });
    }
  });

  // Protected dashboard overview stats endpoint (100% live server-computed data)
  app.get('/backend/admin/overview', requireAdminRole, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const metrics = await computeServerMetricsSummary();
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({
        verifiedBy: req.adminUser?.role,
        stats: {
          ...metrics,
          totalQuestions: metrics.totalFaqs,
          pendingContent: metrics.draftNews + metrics.unreadContactMessages + metrics.openGalaxyReports,
        },
        permissions: {
          canManageContent: true,
          canManageUsers: req.adminUser?.role === 'Super Admin',
          canManageMenus: true,
          canManageSettings: req.adminUser?.role === 'Super Admin',
          canManagePermissions: req.adminUser?.role === 'Super Admin',
        },
      });
    } catch {
      res.status(500).json({ error: 'OVERVIEW_LOAD_FAILED' });
    }
  });

  // Protected real-time SRE observability metrics (Admin only, zero fabricated numbers, zero secrets)
  app.get('/backend/admin/metrics', requireAdminRole, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const snapshot = serverMetrics.getSnapshot();
      const mysqlHealth = await probeMysqlHealth({ runPing: false });
      const pbCfg = getPocketBaseConfigSummary();
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({
        ...snapshot,
        sseClients: {
          cmsActive: cmsSseClients.size,
          cmsMax: MAX_SSE_CLIENTS,
        },
        admissionGate: backendAdmissionGate.stats,
        caches: {
          mediaOptEntries: mediaOptRamCache.size,
          mediaOptBytes: mediaOptRamBytes,
          mediaOptMaxBytes: MEDIA_OPT_RAM_MAX_BYTES,
          cmsVersionCached: Boolean(cmsVersionResponseCache),
          cmsLiteCached: Boolean(cmsLiteResponseCache),
        },
        pocketbase: {
          configured: pbCfg.configured,
          status: pbCfg.configured ? 'configured' : 'not_configured',
        },
        mysql: mysqlHealth,
      });
    } catch {
      res.status(500).json({ error: 'METRICS_LOAD_FAILED' });
    }
  });

  // Super Admin RBAC: List users & roles from member store
  app.get(
    '/backend/admin/users',
    requireAdminRole,
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
        const rows = [...members]
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .slice(0, 250)
          .map((m) => {
            const isRoot = isRootSuperAdminEmail(m.email);
            const resolvedRole: RbacRole = isRoot
              ? 'Super Admin'
              : normalizeAdminRole(m.role) || 'Member';
            return {
              id: m.id,
              email: m.email || m.googleEmail || '',
              displayName: m.displayName || '',
              username: m.xUsername || '',
              role: resolvedRole,
              avatarUrl: m.avatarUrl || null,
              createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
              updatedAt: m.updatedAt ? new Date(m.updatedAt).toISOString() : null,
            };
          });

        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.json({ users: rows, requiresServiceRole: false });
      } catch {
        res.status(500).json({
          error: 'USERS_FETCH_FAILED',
          message: 'เกิดข้อผิดพลาดระหว่างดึงรายชื่อผู้ใช้',
        });
      }
    }
  );

  // Super Admin RBAC: Update user role safely (prevents self-demotion & validates userId/role)
  const USER_ID_RE = /^[a-zA-Z0-9_-]{3,128}$/;
  const ALLOWED_RBAC_ROLES = new Set<RbacRole>(['Member', 'Editor', 'Admin', 'Super Admin']);

  app.patch(
    '/backend/admin/users/:userId/role',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const userId = typeof req.params.userId === 'string' ? req.params.userId.trim() : '';
      const rawRole = typeof req.body?.role === 'string' ? req.body.role.trim() : '';

      if (!USER_ID_RE.test(userId)) {
        res.status(400).json({ error: 'INVALID_USER_ID', message: 'รหัสผู้ใช้ไม่ถูกต้อง' });
        return;
      }
      if (!ALLOWED_RBAC_ROLES.has(rawRole as RbacRole)) {
        res.status(400).json({ error: 'INVALID_ROLE', message: 'สิทธิ์ที่เลือกไม่ถูกต้อง' });
        return;
      }
      const nextRole = rawRole as RbacRole;
      if (req.adminUser?.id === userId) {
        res.status(400).json({
          error: 'CANNOT_CHANGE_OWN_ROLE',
          message: 'ไม่สามารถเปลี่ยนสิทธิ์บัญชีของตนเองได้ เพื่อป้องกันการถูกล็อกออกจากระบบ',
        });
        return;
      }

      try {
        const now = Date.now();
        const nowIso = new Date(now).toISOString();
        const outcome = await withFileLock(fanMembersFile, async () => {
          const members = await readFanMembersFile(fanMembersFile, { bypassCache: true });
          const target = members.find((m) => m.id === userId || m.googleUid === userId);
          if (!target) {
            return { status: 'not_found' as const };
          }
          if (isRootSuperAdminEmail(target.email) && nextRole !== 'Super Admin') {
            return { status: 'root_protected' as const };
          }
          const updated: StoredFanMember = {
            ...target,
            role: nextRole,
            updatedAt: now,
          };
          await writeJsonAtomic(
            fanMembersFile,
            members.map((m) => (m.id === target.id ? updated : m))
          );
          return { status: 'ok' as const, updated };
        });

        if (outcome.status === 'not_found') {
          res.status(404).json({ error: 'USER_NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้นี้' });
          return;
        }
        if (outcome.status === 'root_protected') {
          res.status(400).json({
            error: 'ROOT_SUPER_ADMIN_PROTECTED',
            message: 'ไม่สามารถลดสิทธิ์บัญชี Super Admin หลักของระบบได้',
          });
          return;
        }

        const updatedUser = outcome.updated;
        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'rbac.role_update',
          target: String(updatedUser.email || userId),
          summary: `เปลี่ยนสิทธิ์ผู้ใช้ ${updatedUser.email || userId} เป็น ${nextRole}`,
        });

        res.json({
          ok: true,
          user: {
            id: updatedUser.id,
            email: updatedUser.email || '',
            displayName: updatedUser.displayName || '',
            username: updatedUser.xUsername || '',
            role: nextRole,
            avatarUrl: updatedUser.avatarUrl || null,
            createdAt: updatedUser.createdAt ? new Date(updatedUser.createdAt).toISOString() : null,
            updatedAt: nowIso,
          },
        });
      } catch {
        res.status(500).json({
          error: 'ROLE_UPDATE_ERROR',
          message: 'เกิดข้อผิดพลาดระหว่างบันทึกสิทธิ์ผู้ใช้',
        });
      }
    }
  );

  // Admin Audit Log endpoint (Admin / Super Admin)
  app.get('/backend/admin/audit-log', requireAdminRole, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const entries = await readAdminAuditLogs();
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({ ok: true, entries });
    } catch {
      res.status(500).json({ ok: false, error: 'AUDIT_LOG_READ_FAILED' });
    }
  });

  // Admin Client Error Logs endpoints
  app.get('/backend/admin/client-errors', requireAdminRole, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const errors = await readClientErrors();
      safeSetHeader(res, 'Cache-Control', 'no-store');
      res.json({ ok: true, errors });
    } catch {
      res.status(500).json({ ok: false, error: 'CLIENT_ERRORS_READ_FAILED' });
    }
  });

  app.delete(
    '/backend/admin/client-errors',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await withFileLock(clientErrorsFile, async () => {
          await writeJsonAtomic(clientErrorsFile, { errors: [] }, { backgroundCloudSync: true });
        });
        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'errors.clear',
          summary: 'ล้างรายการบันทึก Client Errors ทั้งหมด',
        });
        res.json({ ok: true });
      } catch {
        res.status(500).json({ ok: false, error: 'CLIENT_ERRORS_CLEAR_FAILED' });
      }
    }
  );

  // Super Admin Backup Export (excludes sensitive credential/member secret stores)
  app.get(
    '/backend/admin/backup',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const [cmsState, fanBackup, galaxyRaw, contactRaw, analytics, auditEntries] = await Promise.all([
          readCmsStateFile(cmsStateFile, { bypassCache: true }).catch(() => ({})),
          readFanGalleryBackup(fanGalleryBackupFile, { bypassCache: true }).catch(() => []),
          readCloudBackedJson<Record<string, unknown>>(galaxyFile, { messages: [], reports: [] }).catch(() => ({
            messages: [],
            reports: [],
          })),
          readCloudBackedJson<Record<string, unknown>>(contactMessagesFile, { messages: [] }).catch(() => ({
            messages: [],
          })),
          readAnalyticsStore().catch(() => null),
          readAdminAuditLogs().catch(() => []),
        ]);

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'backup.export',
          summary: 'ส่งออกไฟล์สำรองข้อมูลเว็บไซต์ (CMS, Gallery, Galaxy, Contact, Audit)',
        });

        safeSetHeader(res, 'Cache-Control', 'no-store');
        res.json({
          ok: true,
          version: '1.0',
          exportedAt: new Date().toISOString(),
          exportedBy: req.adminUser?.email || 'super-admin',
          cmsState,
          fanGalleryBackup: fanBackup,
          littleGalaxy: galaxyRaw,
          contactMessages: contactRaw,
          analytics,
          auditLogCount: auditEntries.length,
        });
      } catch {
        res.status(500).json({
          error: 'BACKUP_EXPORT_FAILED',
          message: 'ไม่สามารถสร้างไฟล์สำรองข้อมูลได้',
        });
      }
    }
  );

  // Super Admin CMS Backup Restore
  app.post(
    '/backend/admin/backup/restore',
    requireAdminRole,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const rawBody = req.body;
        const incomingCms =
          rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
            ? rawBody.cmsState && typeof rawBody.cmsState === 'object' && !Array.isArray(rawBody.cmsState)
              ? (rawBody.cmsState as Record<string, unknown>)
              : (rawBody as Record<string, unknown>)
            : null;

        if (!incomingCms) {
          res.status(400).json({
            error: 'INVALID_BACKUP_FORMAT',
            message: 'รูปแบบไฟล์สำรองข้อมูลไม่ถูกต้อง',
          });
          return;
        }

        const restoredKeys: string[] = [];
        const now = Date.now();
        await withFileLock(cmsStateFile, async () => {
          const current = await readCmsStateFile(cmsStateFile, { bypassCache: true });
          const currentMeta =
            current._meta && typeof current._meta === 'object' && !Array.isArray(current._meta)
              ? { ...(current._meta as Record<string, number>) }
              : {};
          const nextState: Record<string, unknown> = { ...current };

          for (const [key, value] of Object.entries(incomingCms)) {
            if (!ALLOWED_CMS_KEYS.has(key)) continue;
            if (key === 'siteSettings' && value && typeof value === 'object' && !Array.isArray(value)) {
              nextState[key] = { ...(value as Record<string, unknown>), copyright: LOCKED_SITE_COPYRIGHT };
            } else {
              nextState[key] = value;
            }
            const prevTs = typeof currentMeta[key] === 'number' ? currentMeta[key] : 0;
            currentMeta[key] = Math.max(now, prevTs + 1);
            restoredKeys.push(key);
          }

          if (restoredKeys.length === 0) {
            return;
          }

          nextState._meta = currentMeta;
          nextState._updatedBy = req.adminUser?.email || 'super-admin';
          nextState._updatedAt = now;
          await writeJsonAtomic(cmsStateFile, nextState);
          if ('fanGalleryItems' in nextState && Array.isArray(nextState.fanGalleryItems)) {
            await writeJsonAtomic(fanGalleryBackupFile, nextState.fanGalleryItems);
          }
        });

        if (restoredKeys.length === 0) {
          res.status(400).json({
            error: 'NO_VALID_CMS_KEYS',
            message: 'ไม่พบชุดข้อมูล CMS ที่รองรับการกู้คืนในไฟล์นี้',
          });
          return;
        }

        void appendAdminAuditLog({
          actorId: req.adminUser?.id || '',
          actorEmail: req.adminUser?.email || 'super-admin',
          actorRole: req.adminUser?.role || 'Super Admin',
          action: 'backup.restore',
          target: restoredKeys.join(', '),
          summary: `กู้คืนข้อมูล CMS จากไฟล์สำรอง (${restoredKeys.length} หมวดหมู่)`,
        });

        res.json({
          ok: true,
          restoredKeys,
          restoredAt: now,
        });
      } catch {
        res.status(500).json({
          error: 'BACKUP_RESTORE_FAILED',
          message: 'ไม่สามารถกู้คืนข้อมูลจากไฟล์สำรองได้',
        });
      }
    }
  );

  // Agent-ready & Machine-Readable Endpoints (mounted before Vite & static catch-all)
  app.get('/favicon.ico', async (_req: Request, res: Response) => {
    const logoCandidates = [
      path.resolve(__dirname, 'public', 'favicon.ico'),
      path.resolve(process.cwd(), 'public', 'favicon.ico'),
      path.resolve(__dirname, 'dist', 'favicon.ico'),
    ];
    const iconFile = logoCandidates.find((p) => existsSync(p));
    if (iconFile) {
      safeSetHeader(res, 'Cache-Control', 'public, max-age=300, must-revalidate');
      safeSetHeader(res, 'Content-Type', 'image/x-icon');
      res.sendFile(iconFile, (err) => {
        if (err && !res.headersSent) {
          res.status(404).end();
        }
      });
      return;
    }
    res.status(404).end();
  });

  const sendCachedSeoText = async (
    req: Request,
    res: Response,
    cacheKey: string,
    buildBody: () => Promise<string>,
    contentType: string
  ) => {
    let entry = seoTextResponseCache.get(cacheKey);
    if (!entry || Date.now() - entry.builtAt > CLOUD_CACHE_TTL_MS) {
      const text = await buildBody();
      const raw = Buffer.from(text, 'utf8');
      const etag = `"seo-${crypto.createHash('sha1').update(raw).digest('hex')}"`;
      const { brotli, gzip } = await compressBufferBoth(raw, 4);
      entry = { raw, brotli, gzip, etag, builtAt: Date.now() };
      if (seoTextResponseCache.size >= 32) {
        const oldestKey = seoTextResponseCache.keys().next().value;
        if (oldestKey) seoTextResponseCache.delete(oldestKey);
      }
      seoTextResponseCache.set(cacheKey, entry);
    }
    safeSetHeader(res, 'Cache-Control', 'public, max-age=3600');
    sendCachedBufferResponse(req, res, entry, contentType, 200);
  };

  app.get('/robots.txt', async (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    await sendCachedSeoText(
      req,
      res,
      `robots:${origin}`,
      async () => buildRobotsTxt(origin),
      'text/plain; charset=utf-8'
    );
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    await sendCachedSeoText(
      req,
      res,
      `sitemap:${origin}`,
      async () => {
        const cmsState = await readCmsStateFile(cmsStateFile).catch(() => ({}));
        return buildSitemapXml(origin, cmsState);
      },
      'application/xml; charset=utf-8'
    );
  });

  app.get('/llms.txt', async (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    await sendCachedSeoText(
      req,
      res,
      `llms:${origin}`,
      async () => {
        const cmsState = await readCmsStateFile(cmsStateFile).catch(() => ({}));
        return buildLlmsTxt(origin, cmsState);
      },
      'text/plain; charset=utf-8'
    );
  });

  app.get('/.well-known/mcp/server-card.json', async (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    safeSetHeader(res, 'Cache-Control', 'public, max-age=3600');
    safeSetHeader(res, 'Access-Control-Allow-Origin', '*');
    await sendCompressedJson(req, res, buildMcpServerCard(origin));
  });

  app.post('/backend/mcp', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkFanUploadRateLimit(`mcp:${clientIp}`, 60, 60_000)) {
      res.status(429).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32000, message: 'Rate limit exceeded' },
      });
      return;
    }
    try {
      const origin = resolveSiteOrigin(req);
      const cmsState = await readCmsStateFile(cmsStateFile).catch(() => ({}));
      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const rpcResponse = handleMcpJsonRpc(origin, body, cmsState);
      res.json(rpcResponse);
    } catch {
      res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: 'Internal error' } });
    }
  });

  const resolveOptionalGalaxyMember = async (req: Request) => {
    const token = extractMemberToken(req);
    if (!token) return null;
    const decoded = verifyMemberToken(token);
    if (!decoded) return null;
    try {
      const members = await withTimeout(
        readFanMembersFile(fanMembersFile),
        1500,
        'Member lookup timeout'
      );
      const stored = members.find((m) => m.id === decoded.id);
      if (!stored) {
        return {
          id: decoded.id,
          displayName: decoded.displayName,
        };
      }
      const pub = toPublicMemberUser(stored);
      return {
        id: pub.id,
        displayName: pub.displayName,
      };
    } catch {
      return {
        id: decoded.id,
        displayName: decoded.displayName,
      };
    }
  };

  const isPocketBaseConfiguredFlag = () => getPocketBaseConfigSummary().configured;

  registerGalaxyRoutes({
    app,
    galaxyFile,
    readCloudBackedJson,
    writeJsonAtomic,
    isPocketBaseConfigured: isPocketBaseConfiguredFlag,
    resolveOptionalMember: resolveOptionalGalaxyMember,
    requireAdminRole,
    getAdminFromReq: (req: Request) => {
      const a = (req as AuthenticatedRequest).adminUser;
      return a ? { id: a.id, email: a.email, role: a.role } : undefined;
    },
    checkRateLimit: checkFanUploadRateLimit,
    detectSpamKeyword: detectTextSpamOrAdultKeyword,
    sanitizeText: sanitizeFanText,
  });

  registerContactRoutes({
    app,
    contactFile: contactMessagesFile,
    readCloudBackedJson,
    writeJsonAtomic,
    withFileLock,
    requireAdminRole,
    checkRateLimit: checkFanUploadRateLimit,
    detectSpamKeyword: detectTextSpamOrAdultKeyword,
    sanitizeText: sanitizeFanText,
  });

  registerDiceChartRoutes({
    app,
    diceChartFile,
    readCloudBackedJson,
    writeJsonAtomic,
    withFileLock,
    isPocketBaseConfigured: isPocketBaseConfiguredFlag,
    requireAdminRole,
    getAdminFromReq: (req: Request) => {
      const a = (req as AuthenticatedRequest).adminUser;
      return a ? { id: a.id, email: a.email, role: a.role } : undefined;
    },
    checkRateLimit: checkFanUploadRateLimit,
    sanitizeText: sanitizeFanText,
  });

  registerMvCounterRoutes({
    app,
    mvCounterFile,
    readCloudBackedJson,
    writeJsonAtomic,
    withFileLock,
    isPocketBaseConfigured: isPocketBaseConfiguredFlag,
    requireAdminRole,
    checkRateLimit: checkFanUploadRateLimit,
    sanitizeText: sanitizeFanText,
  });

  registerFansubRoutes({
    app,
    fansubFile,
    readCloudBackedJson,
    writeJsonAtomic,
    withFileLock,
    requireAdminRole,
    checkRateLimit: checkFanUploadRateLimit,
    sanitizeText: sanitizeFanText,
  });

  registerDicetubeRoutes({
    app,
    dataDir: path.resolve(__dirname, 'data'),
  });

  registerKetchupShopRoutes(app);

  app.use('/backend', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'BACKEND_ENDPOINT_NOT_FOUND' });
  });

  // Never intercept Hostinger Managed PocketBase paths (/api/ and /_/) in Express/Vite/SPA fallback
  app.use(['/api', '/_'], (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'POCKETBASE_MANAGED_PATH',
      message: 'This path is reserved for Hostinger Managed PocketBase.',
    });
  });

  const isDevLifecycle = process.env.npm_lifecycle_event === 'dev';
  const isRunningTsx = process.execArgv.some((arg) => arg.includes('tsx'));
  const isRunningBundledServer =
    path.basename(process.argv[1] || '').includes('server.bundle') ||
    path.basename(fileURLToPath(import.meta.url)).includes('server.bundle');
  const distIndexExists = existsSync(path.resolve(__dirname, 'dist', 'index.html'));
  const isProductionMode =
    process.env.NODE_ENV === 'production' ||
    ((isRunningBundledServer || process.env.npm_lifecycle_event === 'start') && distIndexExists) ||
    (!isDevLifecycle && !isRunningTsx && distIndexExists);

  const httpServer = http.createServer(app);
  let warmHomeSsrCache: (() => Promise<void>) | null = null;

  if (!isProductionMode) {
    const hmrEnabled = process.env.DISABLE_HMR !== 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled,
        ws: hmrEnabled ? { server: httpServer } : false,
      },
      appType: 'spa',
    });

    if (!hmrEnabled) {
      app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code.replace(
            /let wsTransport = createWebSocketModuleRunnerTransport\(\{[\s\S]*?\}\);/,
            'let wsTransport = { async connect() {}, async disconnect() {}, send() {} };'
          );
          safeSetHeader(res, 'Content-Type', 'application/javascript; charset=utf-8');
          safeSetHeader(res, 'Cache-Control', 'no-cache');
          res.send(patched);
        } catch {
          next();
        }
      });
    }

    // Serve Vite assets/modules directly, then handle SSR/Markdown/Link/404 for HTML document routes
    app.use((req: Request, res: Response, next: NextFunction) => {
      const reqPath = normalizeRoutePath(req.path);
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        vite.middlewares(req, res, next);
        return;
      }
      if (isStaticFileLikePath(reqPath)) {
        vite.middlewares(req, res, next);
        return;
      }
      next();
    });

    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      const pathname = normalizeRoutePath(req.path);
      if (isStaticFileLikePath(pathname)) {
        vite.middlewares(req, res, next);
        return;
      }
      try {
        const origin = resolveSiteOrigin(req);
        const cmsState = await readCmsStateFile(cmsStateFile).catch(() => ({}));
        const isNotFound = !isKnownSpaRoute(pathname, cmsState);
        const statusCode = isNotFound ? 404 : 200;

        const isCrawler = isCrawlerOrBotUserAgent(req.headers['user-agent']);

        safeSetHeader(res, 'Vary', 'Accept, Accept-Encoding, User-Agent');
        safeSetHeader(res, 'Link', buildLinkHeader(origin, pathname));
        safeSetHeader(res, 'Cache-Control', 'no-cache');

        if (acceptsMarkdown(req)) {
          const md = renderMarkdownForRoute(origin, pathname, cmsState, isNotFound);
          await sendTextOrHtmlWithGzip(req, res, statusCode, md, 'text/markdown; charset=utf-8');
          return;
        }

        const pbRuntime = getPocketBaseConfigSummary();
        const runtimeClientConfig = pbRuntime.configured
          ? { pocketbaseUrl: pbRuntime.baseUrl }
          : null;
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const html = injectSeoAndSsrIntoHtml(
          transformed,
          origin,
          pathname,
          cmsState,
          isNotFound,
          runtimeClientConfig,
          { includeVisibleSsrBody: isCrawler }
        );
        await sendTextOrHtmlWithGzip(req, res, statusCode, html, 'text/html; charset=utf-8');
      } catch (err) {
        if (!res.headersSent && !res.writableEnded) {
          vite.middlewares(req, res, next);
        } else {
          next(err);
        }
      }
    });
  } else {
    const candidateDistPaths = [
      path.resolve(__dirname, 'dist'),
      path.resolve(process.cwd(), 'dist'),
    ];
    const distPath =
      candidateDistPaths.find((p) => existsSync(path.join(p, 'index.html'))) ||
      candidateDistPaths[0];
    const assetsPath = path.join(distPath, 'assets');
    const publicPath = existsSync(path.resolve(__dirname, 'public'))
      ? path.resolve(__dirname, 'public')
      : path.resolve(process.cwd(), 'public');

    let cachedDistIndexHtml: string | null = null;
    const readDistIndexTemplate = async (): Promise<string | null> => {
      if (cachedDistIndexHtml) return cachedDistIndexHtml;
      const indexPath = path.join(distPath, 'index.html');
      if (!existsSync(indexPath)) return null;
      cachedDistIndexHtml = await fs.readFile(indexPath, 'utf8');
      return cachedDistIndexHtml;
    };

    // Pre-compressed RAM cache for static JS/CSS/SVG/JSON assets in dist/assets (Brotli + Gzip + 304 ETag)
    const STATIC_RAM_CACHE_MAX_BYTES = 48 * 1024 * 1024;
    const STATIC_RAM_MAX_FILE_BYTES = 3 * 1024 * 1024;
    const COMPRESSIBLE_MIME_BY_EXT: Record<string, string> = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
    };
    let staticRamCacheBytes = 0;
    const staticAssetRamCache = new Map<string, SerializedPayloadCache & { contentType: string; size: number }>();

    const getOrBuildCompressedAsset = async (
      absFilePath: string,
      contentType: string
    ): Promise<(SerializedPayloadCache & { contentType: string; size: number }) | null> => {
      const existing = staticAssetRamCache.get(absFilePath);
      if (existing) return existing;
      try {
        const stat = await fs.stat(absFilePath);
        if (!stat.isFile() || stat.size > STATIC_RAM_MAX_FILE_BYTES) return null;
        const raw = await fs.readFile(absFilePath);
        const { brotli, gzip } = await compressBufferBoth(raw, 4);
        const etag = `"sa-${Math.round(stat.mtimeMs).toString(36)}-${stat.size.toString(36)}"`;
        const entrySize = raw.length + (brotli?.length ?? 0) + (gzip?.length ?? 0);
        while (staticRamCacheBytes + entrySize > STATIC_RAM_CACHE_MAX_BYTES && staticAssetRamCache.size > 0) {
          const oldestKey = staticAssetRamCache.keys().next().value;
          if (!oldestKey) break;
          const oldestVal = staticAssetRamCache.get(oldestKey);
          staticAssetRamCache.delete(oldestKey);
          if (oldestVal) staticRamCacheBytes -= oldestVal.size;
        }
        const entry: SerializedPayloadCache & { contentType: string; size: number } = {
          raw,
          brotli,
          gzip,
          etag,
          builtAt: Date.now(),
          contentType,
          size: entrySize,
        };
        staticAssetRamCache.set(absFilePath, entry);
        staticRamCacheBytes += entrySize;
        return entry;
      } catch {
        return null;
      }
    };

    // Assets are compressed & cached in RAM on first request so boot CPU stays idle for instant HTML TTFB.
    const prewarmStaticAssetsCache = async () => {};

    app.use('/assets', async (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const rel = req.path.replace(/^\/+/, '').replace(/\\/g, '/');
      if (!rel || rel.includes('..')) {
        next();
        return;
      }
      const ext = path.extname(rel).toLowerCase();
      const mime = COMPRESSIBLE_MIME_BY_EXT[ext];
      if (!mime) {
        next();
        return;
      }
      const absPath = path.resolve(assetsPath, rel);
      if (!absPath.startsWith(assetsPath + path.sep)) {
        next();
        return;
      }
      const cached = await getOrBuildCompressedAsset(absPath, mime);
      if (!cached) {
        next();
        return;
      }
      safeSetHeader(res, 'Cache-Control', 'public, max-age=31536000, immutable');
      sendCachedBufferResponse(req, res, cached, cached.contentType);
    });

    app.use(
      '/assets',
      express.static(assetsPath, {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'manifest.webmanifest') {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (base === 'sw.js' || /^workbox-.*\.js$/i.test(base) || base === 'offline.html') {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (
            base === 'favicon.ico' ||
            /^favicon-\d+x\d+\.png$/i.test(base) ||
            base === 'apple-touch-icon.png' ||
            /^pwa-.*\.png$/i.test(base)
          ) {
            res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
          }
        },
      })
    );

    let isAutoBuildingDist = false;
    const ensureBackgroundDistBuild = () => {
      const indexFile = path.join(distPath, 'index.html');
      if (existsSync(indexFile) || isAutoBuildingDist) return;
      const viteCli = path.resolve(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
      if (!existsSync(viteCli)) return;
      isAutoBuildingDist = true;
      console.log('dist/index.html missing — building frontend in background...');
      const child = spawn(process.execPath, [viteCli, 'build', '--bypass-lock'], {
        cwd: path.dirname(distPath),
        env: {
          ...process.env,
          RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS || '1',
          UV_THREADPOOL_SIZE: process.env.UV_THREADPOOL_SIZE || '1',
        },
        stdio: 'inherit',
      });
      child.on('exit', () => {
        cachedDistIndexHtml = null;
        staticAssetRamCache.clear();
        staticRamCacheBytes = 0;
        ssrHtmlCache.clear();
        isAutoBuildingDist = false;
        void prewarmStaticAssetsCache();
      });
      child.on('error', () => {
        isAutoBuildingDist = false;
      });
    };
    if (process.env.AUTO_BUILD_DIST === 'true' || !existsSync(path.join(distPath, 'index.html'))) {
      ensureBackgroundDistBuild();
    }

    app.use(express.static(publicPath, { index: false, maxAge: '1d' }));

    warmHomeSsrCache = async () => {
      const templateHtml = await readDistIndexTemplate();
      if (!templateHtml) return;
      const cmsState = await readCmsStateFile(cmsStateFile).catch(() => ({}));
      const pbRuntime = getPocketBaseConfigSummary();
      const runtimeClientConfig = pbRuntime.configured
        ? { pocketbaseUrl: pbRuntime.baseUrl }
        : null;
      const warmOrigins = [`https://prizefordice.com`, `http://127.0.0.1:${PORT}`];
      for (const origin of warmOrigins) {
        const ssrKey = `${origin}|/|html|200`;
        if (ssrHtmlCache.has(ssrKey)) continue;
        const body = injectSeoAndSsrIntoHtml(
          templateHtml,
          origin,
          '/',
          cmsState,
          false,
          runtimeClientConfig,
          { includeVisibleSsrBody: false }
        );
        const raw = Buffer.from(body, 'utf8');
        const etag = `"${crypto.createHash('sha1').update(raw).digest('hex')}"`;
        const { brotli, gzip } = await compressBufferBoth(raw, 4);
        ssrHtmlCache.set(ssrKey, {
          raw,
          brotli,
          gzip,
          etag,
          builtAt: Date.now(),
          statusCode: 200,
          contentType: 'text/html; charset=utf-8',
          linkHeader: buildLinkHeader(origin, '/'),
        });
      }
    };

    app.get('*', async (req: Request, res: Response) => {
      try {
        const pathname = normalizeRoutePath(req.path);
        const origin = resolveSiteOrigin(req);

        // Missing static file (e.g. broken .jpg/.png/.js) returns real 404 instead of SPA HTML
        if (isStaticFileLikePath(pathname) && pathname !== '/index.html') {
          if (!res.headersSent) res.status(404).type('text/plain; charset=utf-8').send('Not Found');
          return;
        }

        const effectivePath = pathname === '/index.html' ? '/' : pathname;
        const isAdminPage = effectivePath === '/admin' || effectivePath.startsWith('/admin/');
        const wantsMd = acceptsMarkdown(req);
        const isCrawler = !wantsMd && isCrawlerOrBotUserAgent(req.headers['user-agent']);
        const needsDynamicCmsCheck = effectivePath.startsWith('/schedule/');
        const preloadedCmsState = needsDynamicCmsCheck
          ? await readCmsStateFile(cmsStateFile).catch(() => ({}))
          : undefined;
        const isNotFound =
          !isKnownSpaRoute(pathname, preloadedCmsState) && pathname !== '/index.html';
        const statusCode = isNotFound ? 404 : 200;
        const ssrKey = `${origin}|${effectivePath}|${wantsMd ? 'md' : isCrawler ? 'bot-html' : 'html'}|${statusCode}`;

        const cachedSsr = !isAdminPage ? ssrHtmlCache.get(ssrKey) : undefined;
        if (cachedSsr && Date.now() - cachedSsr.builtAt < SSR_CACHE_TTL_MS) {
          safeSetHeader(res, 'Vary', 'Accept, Accept-Encoding, User-Agent');
          safeSetHeader(res, 'Link', cachedSsr.linkHeader);
          safeSetHeader(res, 'Cache-Control', 'no-cache');
          sendCachedBufferResponse(req, res, cachedSsr, cachedSsr.contentType, cachedSsr.statusCode);
          return;
        }

        let buildPromise = inFlightSsrBuilds.get(ssrKey);
        if (!buildPromise) {
          buildPromise = (async (): Promise<SsrHtmlCacheEntry | null> => {
            const [cmsState, templateHtml] = await Promise.all([
              preloadedCmsState
                ? Promise.resolve(preloadedCmsState)
                : readCmsStateFile(cmsStateFile).catch(() => ({})),
              wantsMd ? Promise.resolve('md') : readDistIndexTemplate(),
            ]);
            if (!wantsMd && !templateHtml) {
              return null;
            }
            const pbRuntime = getPocketBaseConfigSummary();
            const runtimeClientConfig = pbRuntime.configured
              ? { pocketbaseUrl: pbRuntime.baseUrl }
              : null;
            const linkHeader = buildLinkHeader(origin, effectivePath);
            const contentType = wantsMd
              ? 'text/markdown; charset=utf-8'
              : 'text/html; charset=utf-8';
            const body = wantsMd
              ? renderMarkdownForRoute(origin, effectivePath, cmsState, isNotFound)
              : injectSeoAndSsrIntoHtml(
                  templateHtml as string,
                  origin,
                  effectivePath,
                  cmsState,
                  isNotFound,
                  runtimeClientConfig,
                  { includeVisibleSsrBody: isCrawler }
                );
            const raw = Buffer.from(body, 'utf8');
            const etag = `"${crypto.createHash('sha1').update(raw).digest('hex')}"`;
            const { brotli, gzip } = await compressBufferBoth(raw, 4);
            const entry: SsrHtmlCacheEntry = {
              raw,
              brotli,
              gzip,
              etag,
              builtAt: Date.now(),
              statusCode,
              contentType,
              linkHeader,
            };
            if (!isAdminPage) {
              if (ssrHtmlCache.size >= MAX_SSR_CACHE_ENTRIES) {
                const oldestKey = ssrHtmlCache.keys().next().value;
                if (oldestKey) ssrHtmlCache.delete(oldestKey);
              }
              ssrHtmlCache.set(ssrKey, entry);
            }
            return entry;
          })().finally(() => {
            inFlightSsrBuilds.delete(ssrKey);
          });
          inFlightSsrBuilds.set(ssrKey, buildPromise);
        }

        const builtSsr = await buildPromise;
        if (!builtSsr) {
          ensureBackgroundDistBuild();
          safeSetHeader(res, 'Retry-After', '2');
          if (!res.headersSent) {
            res
              .status(503)
              .send(
                isAutoBuildingDist
                  ? '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"></head><body style="font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#0d0c12;color:#f4f3f8"><p>กำลังเตรียมหน้าเว็บไซต์สักครู่...</p></body></html>'
                  : 'Application build not found. Run "npm run build" before starting production server.'
              );
          }
          return;
        }

        safeSetHeader(res, 'Vary', 'Accept, Accept-Encoding, User-Agent');
        safeSetHeader(res, 'Link', builtSsr.linkHeader);
        safeSetHeader(
          res,
          'Cache-Control',
          isAdminPage ? 'no-store, no-cache, must-revalidate' : 'no-cache'
        );
        sendCachedBufferResponse(req, res, builtSsr, builtSsr.contentType, builtSsr.statusCode);
      } catch {
        if (!res.headersSent && !res.writableEnded) {
          res.status(500).type('text/plain; charset=utf-8').send('Internal Server Error');
        }
      }
    });
  }

  // Express terminal error handler preventing ERR_HTTP_HEADERS_SENT crashes
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const status =
      err && typeof err === 'object' && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const type =
      err && typeof err === 'object' && 'type' in err && typeof (err as { type?: unknown }).type === 'string'
        ? (err as { type: string }).type
        : '';
    if (res.headersSent || res.writableEnded) {
      next(err);
      return;
    }
    if (status === 413 || type === 'entity.too.large') {
      res.status(413).json({ error: 'PAYLOAD_TOO_LARGE' });
      return;
    }
    if (status === 400 || type === 'entity.parse.failed') {
      res.status(400).json({ error: 'INVALID_JSON_BODY' });
      return;
    }
    console.error('Express error:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'INTERNAL_SERVER_ERROR' });
  });

  httpServer.keepAliveTimeout = 61_000;
  httpServer.headersTimeout = 65_000;
  httpServer.requestTimeout = 30_000;

  let shuttingDown = false;
  const gracefulShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Server] Received ${signal}, closing connections gracefully...`);
    for (const client of cmsSseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    cmsSseClients.clear();
    cmsSseClientsByIp.clear();
    serverMetrics.destroy();
    const finishShutdown = () => {
      void closeMysqlPool().finally(() => {
        process.exit(0);
      });
    };
    httpServer.close(finishShutdown);
    setTimeout(() => {
      void closeMysqlPool().finally(() => {
        process.exit(0);
      });
    }, 5000).unref();
  };
  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.once('SIGINT', () => gracefulShutdown('SIGINT'));

  httpServer.listen(PORT, HOST, () => {
    console.log(`PRIZE FOR DICE server running on http://${HOST}:${PORT}`);
    // Gently warm local CMS state, homepage SSR HTML cache & API payloads after boot so cold requests stay responsive
    setTimeout(() => {
      void (async () => {
        try {
          const state = await readCmsStateFile(cmsStateFile).catch(
            () => ({} as Record<string, unknown>)
          );
          if (warmHomeSsrCache) {
            await warmHomeSsrCache().catch(() => {});
          }
          cmsVersionResponseCache = await buildSerializedPayload({
            ok: true,
            _updatedAt: state._updatedAt ?? 0,
            _meta: state._meta ?? {},
          });
          setTimeout(() => {
            void (async () => {
              try {
                await pullLatestCmsFromUpstreams({ force: true }).catch(() => {});
                await readGalleryCommentsMap().catch(() => ({}));
                cmsLiteResponseCache = await buildCmsPayload({ bypassCache: false, lite: true });
              } catch {
                // Non-fatal background warm-up
              }
            })();
          }, 1200).unref();
        } catch {
          // Non-fatal background warm-up
        }
      })();
    }, 50).unref();
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason instanceof Error ? reason.stack || reason.message : reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err instanceof Error ? err.stack || err.message : err);
});

startServer();
