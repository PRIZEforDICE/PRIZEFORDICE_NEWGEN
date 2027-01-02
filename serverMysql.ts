import mysql from 'mysql2/promise';
import type { Pool, PoolConnection, PoolOptions, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export interface MysqlFeatureFlags {
  enabled: boolean;
  analyticsEnabled: boolean;
  campaignEnabled: boolean;
  gameEnabled: boolean;
}

export interface MysqlRuntimeConfig {
  flags: MysqlFeatureFlags;
  configured: boolean;
  databaseUrl: string;
  connectionLimit: number;
  maxIdle: number;
  idleTimeoutMs: number;
  queueLimit: number;
  connectTimeoutMs: number;
  queryTimeoutMs: number;
  sslEnabled: boolean;
}

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerOptions {
  failureThreshold: number;
  resetTimeoutMs: number;
}

export interface CircuitBreaker {
  canExecute: (now?: number) => boolean;
  recordSuccess: () => void;
  recordFailure: (now?: number) => void;
  getState: (now?: number) => CircuitState;
  getConsecutiveFailures: () => number;
}

export function createCircuitBreaker(options: CircuitBreakerOptions): CircuitBreaker {
  const failureThreshold = Math.max(1, options.failureThreshold);
  const resetTimeoutMs = Math.max(1_000, options.resetTimeoutMs);
  let state: CircuitState = 'closed';
  let consecutiveFailures = 0;
  let openedAt = 0;

  return {
    getState(now = Date.now()): CircuitState {
      if (state === 'open' && now - openedAt >= resetTimeoutMs) {
        return 'half-open';
      }
      return state;
    },
    getConsecutiveFailures(): number {
      return consecutiveFailures;
    },
    canExecute(now = Date.now()): boolean {
      if (state === 'closed') return true;
      if (state === 'open' && now - openedAt >= resetTimeoutMs) {
        state = 'half-open';
        return true;
      }
      return state === 'half-open';
    },
    recordSuccess(): void {
      consecutiveFailures = 0;
      state = 'closed';
      openedAt = 0;
    },
    recordFailure(now = Date.now()): void {
      consecutiveFailures += 1;
      if (state === 'half-open' || consecutiveFailures >= failureThreshold) {
        state = 'open';
        openedAt = now;
      }
    },
  };
}

function parseBoolEnv(raw: string | undefined, defaultValue = false): boolean {
  if (raw === undefined || raw === null) return defaultValue;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return defaultValue;
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on';
}

function parseClampedInt(
  raw: string | undefined,
  defaultValue: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(parsed)) return defaultValue;
  return Math.max(min, Math.min(max, parsed));
}

export function isValidMysqlUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'mysql:' || parsed.protocol === 'mariadb:';
  } catch {
    return false;
  }
}

export function parseMysqlConfig(env: NodeJS.ProcessEnv = process.env): MysqlRuntimeConfig {
  const databaseUrl = (env.DATABASE_URL || '').trim();
  const configured = isValidMysqlUrl(databaseUrl);
  const connectionLimit = parseClampedInt(env.MYSQL_CONNECTION_LIMIT, 10, 1, 50);
  const maxIdle = Math.min(parseClampedInt(env.MYSQL_MAX_IDLE, 5, 0, 50), connectionLimit);
  const queueLimit = parseClampedInt(env.MYSQL_QUEUE_LIMIT, 100, 1, 1000);
  const idleTimeoutMs = parseClampedInt(env.MYSQL_IDLE_TIMEOUT_MS, 60_000, 5_000, 600_000);
  const connectTimeoutMs = parseClampedInt(env.MYSQL_CONNECT_TIMEOUT_MS, 10_000, 1_000, 30_000);
  const queryTimeoutMs = parseClampedInt(env.MYSQL_QUERY_TIMEOUT_MS, 8_000, 500, 30_000);
  const sslEnabled = parseBoolEnv(env.MYSQL_SSL, false);

  const enabled = parseBoolEnv(env.MYSQL_ENABLED, false);
  return {
    flags: {
      enabled,
      analyticsEnabled: enabled && parseBoolEnv(env.MYSQL_ANALYTICS_ENABLED, false),
      campaignEnabled: enabled && parseBoolEnv(env.MYSQL_CAMPAIGN_ENABLED, false),
      gameEnabled: enabled && parseBoolEnv(env.MYSQL_GAME_ENABLED, false),
    },
    configured,
    databaseUrl,
    connectionLimit,
    maxIdle,
    idleTimeoutMs,
    queueLimit,
    connectTimeoutMs,
    queryTimeoutMs,
    sslEnabled,
  };
}

/**
 * Strips any potential credentials, connection URLs, or host details from MySQL errors.
 */
export function sanitizeMysqlErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    const code = (err as { code: string }).code;
    if (/^[A-Z0-9_]{2,48}$/.test(code)) return code;
  }
  if (err instanceof Error && /timeout/i.test(err.message)) {
    return 'MYSQL_TIMEOUT';
  }
  return 'MYSQL_QUERY_ERROR';
}

let cachedPool: Pool | null = null;
let cachedConfigSnapshot: MysqlRuntimeConfig | null = null;
const circuitBreaker = createCircuitBreaker({ failureThreshold: 5, resetTimeoutMs: 30_000 });

const runtimeStats = {
  totalQueries: 0,
  failedQueries: 0,
  rejectedByCircuit: 0,
  droppedAnalyticsEvents: 0,
  flushedAnalyticsEvents: 0,
  lastErrorCode: null as string | null,
  lastErrorAt: null as number | null,
  lastSuccessAt: null as number | null,
};

interface QueuedAnalyticsPageview {
  path: string;
  eventDate: string;
  tsMs: number;
}

const MAX_ANALYTICS_QUEUE = 1000;
const ANALYTICS_FLUSH_BATCH_SIZE = 100;
const ANALYTICS_FLUSH_INTERVAL_MS = 10_000;
const analyticsQueue: QueuedAnalyticsPageview[] = [];
let analyticsFlushTimer: NodeJS.Timeout | null = null;
let analyticsFlushRunning = false;

function buildPoolOptions(cfg: MysqlRuntimeConfig): PoolOptions {
  const parsed = new URL(cfg.databaseUrl);
  const database = parsed.pathname.replace(/^\/+/, '');
  const options: PoolOptions = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username || ''),
    password: decodeURIComponent(parsed.password || ''),
    database: database || undefined,
    waitForConnections: true,
    connectionLimit: cfg.connectionLimit,
    maxIdle: cfg.maxIdle,
    idleTimeout: cfg.idleTimeoutMs,
    queueLimit: cfg.queueLimit,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    connectTimeout: cfg.connectTimeoutMs,
    multipleStatements: false,
    charset: 'utf8mb4',
    timezone: 'Z',
    decimalNumbers: true,
  };
  if (cfg.sslEnabled) {
    options.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  }
  return options;
}

export function getMysqlConfig(): MysqlRuntimeConfig {
  if (!cachedConfigSnapshot) {
    cachedConfigSnapshot = parseMysqlConfig(process.env);
  }
  return cachedConfigSnapshot;
}

/**
 * Returns the shared singleton MySQL pool ONLY when MYSQL_ENABLED=true and DATABASE_URL is valid.
 * Never creates a new pool per request, and never opens sockets when disabled.
 */
export function getMysqlPool(): Pool | null {
  const cfg = getMysqlConfig();
  if (!cfg.flags.enabled || !cfg.configured) {
    return null;
  }
  if (!cachedPool) {
    cachedPool = mysql.createPool(buildPoolOptions(cfg));
  }
  return cachedPool;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('MYSQL_QUERY_TIMEOUT')), timeoutMs);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function executeMysqlQuery<T extends RowDataPacket[] | ResultSetHeader>(
  sql: string,
  params: ReadonlyArray<string | number | boolean | null> = []
): Promise<T | null> {
  const pool = getMysqlPool();
  if (!pool) return null;
  if (!circuitBreaker.canExecute()) {
    runtimeStats.rejectedByCircuit += 1;
    return null;
  }
  const cfg = getMysqlConfig();
  runtimeStats.totalQueries += 1;
  try {
    const [rows] = await withTimeout(
      pool.execute<T>(sql, params as (string | number | boolean | null)[]),
      cfg.queryTimeoutMs
    );
    circuitBreaker.recordSuccess();
    runtimeStats.lastSuccessAt = Date.now();
    return rows;
  } catch (err) {
    const code = sanitizeMysqlErrorCode(err);
    circuitBreaker.recordFailure();
    runtimeStats.failedQueries += 1;
    runtimeStats.lastErrorCode = code;
    runtimeStats.lastErrorAt = Date.now();
    throw Object.assign(new Error(code), { code });
  }
}

export async function withMysqlTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T | null> {
  const pool = getMysqlPool();
  if (!pool) return null;
  if (!circuitBreaker.canExecute()) {
    runtimeStats.rejectedByCircuit += 1;
    return null;
  }
  const cfg = getMysqlConfig();
  const conn = await withTimeout(pool.getConnection(), cfg.connectTimeoutMs);
  try {
    await conn.beginTransaction();
    const result = await withTimeout(fn(conn), cfg.queryTimeoutMs);
    await conn.commit();
    circuitBreaker.recordSuccess();
    runtimeStats.lastSuccessAt = Date.now();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // Ignore rollback errors on broken connections
    }
    const code = sanitizeMysqlErrorCode(err);
    circuitBreaker.recordFailure();
    runtimeStats.failedQueries += 1;
    runtimeStats.lastErrorCode = code;
    runtimeStats.lastErrorAt = Date.now();
    throw Object.assign(new Error(code), { code });
  } finally {
    conn.release();
  }
}

/**
 * Optional, non-blocking analytics mirror to Hostinger MySQL when explicitly enabled via:
 *   MYSQL_ENABLED=true
 *   MYSQL_ANALYTICS_ENABLED=true
 * Never throws or blocks the HTTP response. Uses bounded drop-oldest queue under bursts.
 */
export function enqueueMysqlAnalyticsPageview(cleanPath: string, eventDate: string): void {
  const cfg = getMysqlConfig();
  if (!cfg.flags.analyticsEnabled || !cfg.configured) return;
  if (analyticsQueue.length >= MAX_ANALYTICS_QUEUE) {
    analyticsQueue.shift();
    runtimeStats.droppedAnalyticsEvents += 1;
  }
  analyticsQueue.push({
    path: cleanPath.slice(0, 120),
    eventDate: eventDate.slice(0, 10),
    tsMs: Date.now(),
  });
  if (!analyticsFlushTimer) {
    analyticsFlushTimer = setTimeout(() => {
      analyticsFlushTimer = null;
      void flushMysqlAnalyticsQueue();
    }, ANALYTICS_FLUSH_INTERVAL_MS);
    analyticsFlushTimer.unref?.();
  }
}

export async function flushMysqlAnalyticsQueue(): Promise<void> {
  if (analyticsFlushRunning || analyticsQueue.length === 0) return;
  const cfg = getMysqlConfig();
  if (!cfg.flags.analyticsEnabled || !cfg.configured) {
    analyticsQueue.length = 0;
    return;
  }
  if (!circuitBreaker.canExecute()) return;

  analyticsFlushRunning = true;
  const batch = analyticsQueue.splice(0, ANALYTICS_FLUSH_BATCH_SIZE);
  try {
    // Aggregate counts per (event_date, path) in memory to drastically minimize MySQL write load
    const aggregated = new Map<string, { eventDate: string; path: string; count: number }>();
    for (const ev of batch) {
      const key = `${ev.eventDate}\0${ev.path}`;
      const existing = aggregated.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        aggregated.set(key, { eventDate: ev.eventDate, path: ev.path, count: 1 });
      }
    }
    const rows = Array.from(aggregated.values());
    if (rows.length === 0) return;

    const placeholders = rows.map(() => '(?, ?, ?)').join(', ');
    const params: (string | number)[] = [];
    for (const row of rows) {
      params.push(row.eventDate, row.path, row.count);
    }

    await executeMysqlQuery<ResultSetHeader>(
      `INSERT INTO pfd_analytics_daily (event_date, page_path, view_count)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE view_count = view_count + VALUES(view_count), updated_at = CURRENT_TIMESTAMP`,
      params
    );
    runtimeStats.flushedAnalyticsEvents += batch.length;
  } catch {
    // Non-fatal optional mirror: keep primary PocketBase/file analytics intact without retry storm
  } finally {
    analyticsFlushRunning = false;
    if (analyticsQueue.length > 0 && !analyticsFlushTimer && circuitBreaker.canExecute()) {
      analyticsFlushTimer = setTimeout(() => {
        analyticsFlushTimer = null;
        void flushMysqlAnalyticsQueue();
      }, ANALYTICS_FLUSH_INTERVAL_MS);
      analyticsFlushTimer.unref?.();
    }
  }
}

export interface MysqlHealthSummary {
  enabled: boolean;
  configured: boolean;
  status: 'disabled' | 'unconfigured' | 'connected' | 'degraded';
  flags: MysqlFeatureFlags;
  circuitState: CircuitState;
  latencyMs: number | null;
  poolConfig: {
    connectionLimit: number;
    maxIdle: number;
    queueLimit: number;
    idleTimeoutMs: number;
    connectTimeoutMs: number;
    queryTimeoutMs: number;
    sslEnabled: boolean;
  };
  stats: {
    totalQueries: number;
    failedQueries: number;
    rejectedByCircuit: number;
    queuedAnalyticsEvents: number;
    flushedAnalyticsEvents: number;
    droppedAnalyticsEvents: number;
    lastErrorCode: string | null;
    lastErrorAt: number | null;
    lastSuccessAt: number | null;
  };
}

let cachedProbe: { checkedAt: number; latencyMs: number | null; connected: boolean } | null = null;
const PROBE_CACHE_MS = 15_000;

export async function probeMysqlHealth(options?: { runPing?: boolean }): Promise<MysqlHealthSummary> {
  const cfg = getMysqlConfig();
  const baseSummary: MysqlHealthSummary = {
    enabled: cfg.flags.enabled,
    configured: cfg.configured,
    status: !cfg.flags.enabled
      ? 'disabled'
      : !cfg.configured
        ? 'unconfigured'
        : 'degraded',
    flags: cfg.flags,
    circuitState: circuitBreaker.getState(),
    latencyMs: null,
    poolConfig: {
      connectionLimit: cfg.connectionLimit,
      maxIdle: cfg.maxIdle,
      queueLimit: cfg.queueLimit,
      idleTimeoutMs: cfg.idleTimeoutMs,
      connectTimeoutMs: cfg.connectTimeoutMs,
      queryTimeoutMs: cfg.queryTimeoutMs,
      sslEnabled: cfg.sslEnabled,
    },
    stats: {
      totalQueries: runtimeStats.totalQueries,
      failedQueries: runtimeStats.failedQueries,
      rejectedByCircuit: runtimeStats.rejectedByCircuit,
      queuedAnalyticsEvents: analyticsQueue.length,
      flushedAnalyticsEvents: runtimeStats.flushedAnalyticsEvents,
      droppedAnalyticsEvents: runtimeStats.droppedAnalyticsEvents,
      lastErrorCode: runtimeStats.lastErrorCode,
      lastErrorAt: runtimeStats.lastErrorAt,
      lastSuccessAt: runtimeStats.lastSuccessAt,
    },
  };

  if (!cfg.flags.enabled || !cfg.configured) {
    return baseSummary;
  }

  const now = Date.now();
  if (!options?.runPing) {
    if (cachedProbe && now - cachedProbe.checkedAt < PROBE_CACHE_MS) {
      baseSummary.status = cachedProbe.connected ? 'connected' : 'degraded';
      baseSummary.latencyMs = cachedProbe.latencyMs;
    } else if (runtimeStats.lastSuccessAt && circuitBreaker.getState() === 'closed') {
      baseSummary.status = 'connected';
    }
    return baseSummary;
  }

  if (cachedProbe && now - cachedProbe.checkedAt < PROBE_CACHE_MS) {
    baseSummary.status = cachedProbe.connected ? 'connected' : 'degraded';
    baseSummary.latencyMs = cachedProbe.latencyMs;
    return baseSummary;
  }

  const startedAt = Date.now();
  try {
    await executeMysqlQuery<RowDataPacket[]>('SELECT 1 AS ok');
    const latencyMs = Math.max(0, Date.now() - startedAt);
    cachedProbe = { checkedAt: now, latencyMs, connected: true };
    baseSummary.status = 'connected';
    baseSummary.latencyMs = latencyMs;
  } catch {
    cachedProbe = { checkedAt: now, latencyMs: null, connected: false };
    baseSummary.status = 'degraded';
    baseSummary.latencyMs = null;
  }
  baseSummary.circuitState = circuitBreaker.getState();
  return baseSummary;
}

export async function closeMysqlPool(): Promise<void> {
  if (analyticsFlushTimer) {
    clearTimeout(analyticsFlushTimer);
    analyticsFlushTimer = null;
  }
  if (analyticsQueue.length > 0) {
    await flushMysqlAnalyticsQueue().catch(() => {});
  }
  if (cachedPool) {
    const pool = cachedPool;
    cachedPool = null;
    try {
      await pool.end();
    } catch {
      // Ignore close errors during shutdown
    }
  }
}
