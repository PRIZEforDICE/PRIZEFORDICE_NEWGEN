# CHANGELOG.md

## Unreleased — Infrastructure, Security, MySQL Readiness & Performance (Dev Verified Only)

### Security
- Upgraded `minimatch` override to `>=11.0.25` (resolved **`11.0.33`**) and added `@isaacs/nonrecursive-glob-match` override `>=1.1.13` (resolved **`1.1.15`**) in `package.json` and synchronized `package-lock.json`.
- Verified `npm audit` and `npm audit --omit=dev` report **`found 0 vulnerabilities`**.
- Added `X-DNS-Prefetch-Control: off` and `X-Permitted-Cross-Domain-Policies: none` response headers in `server.ts`.
- Added strict server-side-only MySQL env validation, credential stripping in `sanitizeMysqlErrorCode`, and `multipleStatements: false` prepared-statement enforcement.

### Added
- `serverMysql.ts` — Optional singleton `mysql2/promise` connection pool (`mysql2@3.27.0`) with feature flags (all `false` by default), circuit breaker, timeout guards, transaction helper, and bounded async analytics batch queue.
- `serverTrafficGuard.ts` — `SingleFlightGroup`, `SlidingWindowRateLimiter`, `ConcurrencyGate`, `computeBackoffWithJitterMs`, and `IdempotencyStore`.
- `serverMetrics.ts` — Real-time ring-buffer observability collector (latency P50/P95/P99, rolling 60s RPS, HTTP status buckets, event-loop lag, memory/CPU).
- `serverInfrastructure.test.ts` — 11 new unit tests (20/20 total passing with existing suites).
- `scripts/local-load-test.mjs` — Safe localhost-only load-test script (hard-blocks non-localhost targets).
- `sql/hostinger_mysql_schema.sql` — Reference-only MariaDB/MySQL schema (not auto-executed).
- Endpoints: `GET /backend/health/live`, `GET /backend/health/ready`, and Admin-protected `GET /backend/admin/metrics`.
- Docs: `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, `PERFORMANCE.md`, `SECURITY.md`, `LOAD_TEST_REPORT.md`, `BACKUP_AND_RECOVERY.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, and updated `.env.example`.

### Performance
- Added 5-second single-flight RAM cache (Brotli/Gzip/ETag) with instant write invalidation to `GET /backend/giveaways` and `GET /backend/giveaway/:slug`, cutting local P50 latency by **73.7%–84.0%** across 10–100 concurrent requests.
- Added bounded admission control (`MAX_CONCURRENT_API_REQUESTS`, default `500`) for non-health `/backend/*` endpoints returning `HTTP 503` + `Retry-After: 2` under extreme bursts.

### Preserved
- 100% of existing UI/UX, typography, animations, images, PocketBase schemas, authentication, GiveAway files, and live production (`prizefordice.com` untouched).
