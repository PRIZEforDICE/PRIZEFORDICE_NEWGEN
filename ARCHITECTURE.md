# ARCHITECTURE.md — PRIZE FOR DICE System Architecture

## 1. High-Level Overview (Hybrid, Safe-by-Default)
PRIZE FOR DICE runs a unified **React 19 + Vite 8 SPA + Express 4 (`server.ts` / `server.bundle.mjs`)** runtime on Node.js >= 22 (`server.js` entry point for Hostinger).

```
Browser / PWA (React 19 + Workbox SW)
        │
        ▼
Hostinger CDN / Reverse Proxy (HTTPS, TLS termination)
        │
        ▼
Express 4 Server (server.js -> server.bundle.mjs)
  ├── Security Headers + Metrics Middleware (serverMetrics.ts)
  ├── Admission Control Gate (ConcurrencyGate: MAX_CONCURRENT_API_REQUESTS=500)
  ├── Brotli / Gzip + ETag Cached Public Payloads
  │     ├── /backend/cms/version (RAM cached + single-flight)
  │     ├── /backend/status (5s coalesced cache)
  │     ├── /backend/giveaways & /backend/giveaway/:slug (5s single-flight RAM cache)
  │     └── /backend/media/opt (Sharp WebP cache, 96 MB bounded RAM + disk)
  ├── Health & Observability Probes
  │     ├── GET /backend/health (legacy-compatible)
  │     ├── GET /backend/health/live (zero-I/O liveness)
  │     ├── GET /backend/health/ready (dependency readiness)
  │     └── GET /backend/admin/metrics (Admin-only live SRE snapshot)
  ├── Primary Persistence (Single Source of Truth)
  │     ├── PocketBase (Auth, RBAC, collections, SQLite)
  │     └── DATA_DIR Persistent JSON & Binary Stores (cms-state, GiveAway, uploads)
  └── Optional Secondary Database (Feature-Flagged OFF by default)
        └── serverMysql.ts (mysql2/promise pool + circuit breaker)
              Active ONLY when MYSQL_ENABLED=true & valid DATABASE_URL
```

## 2. Key Modules Added
- **`serverMysql.ts`**: Singleton `mysql2/promise` connection pool, strict env-gated feature flags (`MYSQL_ENABLED=false` default), circuit breaker (5 failures → 30s open cooldown → half-open probe), parameterized query timeout helper, transaction rollback wrapper, bounded drop-oldest analytics batch queue (1,000 events max, 10s flush), and credential-free health summary.
- **`serverTrafficGuard.ts`**: Zero-dependency primitives: `SingleFlightGroup`, `SlidingWindowRateLimiter`, `ConcurrencyGate`, `computeBackoffWithJitterMs`, and `IdempotencyStore`.
- **`serverMetrics.ts`**: Fixed-size ring buffer (512 samples) tracking real latency percentiles (P50/P95/P99), 60-second rolling RPS, HTTP 2xx/3xx/4xx/5xx counts, in-flight requests, Node `monitorEventLoopDelay`, CPU loadavg, and memory RSS/heap. Unsupported host metrics (`diskIops`, `networkBandwidth`) explicitly report `'unavailable'`.
- **`sql/hostinger_mysql_schema.sql`**: Reference-only InnoDB schema (`utf8mb4_unicode_ci`) — never auto-executed on boot.

## 3. Caching Layers
1. **Browser & Service Worker (`src/sw.ts`)**: Hashed `/assets/*.{js,css,woff2}` via CacheFirst; Google Fonts & `/backend/media/opt` via StaleWhileRevalidate; `/backend/*`, `/admin`, `/GiveAway/` strictly excluded from SW caching.
2. **CDN / Edge (`hcdn`)**: Public static images, CSS, JS, fonts, and media responses carry `Cache-Control` + `ETag`; GiveAway 404s explicitly emit `Cache-Control: no-store`.
3. **Server Application RAM Cache**: Bounded LRU-like `mediaOptRamCache` (96 MB cap), `cmsVersionResponseCache`, `cmsLiteResponseCache`, `cachedStatusPayload` (5s), `giveawayListCache` (5s single-flight), `giveawayFolderCache` (5s single-flight, invalidated immediately on any catalog mutation).

## 4. Fault Tolerance & Graceful Shutdown
- If optional MySQL fails or is disabled, primary PocketBase/file routes continue working uninterrupted.
- On `SIGTERM`/`SIGINT`, Express closes SSE streams, stops event-loop monitor, drains HTTP server, flushes any queued optional MySQL analytics batch, and cleanly ends the MySQL pool (5s safety deadline).
- Admission gate sheds excess concurrent `/backend/*` requests above `MAX_CONCURRENT_API_REQUESTS` (default 500) with `HTTP 503` + `Retry-After: 2`, keeping `/backend/health*` and static pages responsive.
