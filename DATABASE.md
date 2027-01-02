# DATABASE.md — Hybrid Database Architecture (PocketBase + Optional Hostinger MySQL)

## 1. Single Source of Truth Matrix
| Data Domain | Active Primary Store | Optional MySQL Role (`MYSQL_ENABLED=true`) | Dual-Write Risk Mitigation |
| --- | --- | --- | --- |
| Admin / Member Accounts, Auth & Sessions | **PocketBase** (`admins`, auth collections) | None (stays in PocketBase) | No dual-write |
| News, Schedules, Works, FAQs, Banners, CMS | **PocketBase** + `DATA_DIR/cms-state.json` | None (stays in PocketBase) | No dual-write |
| GiveAway Folders & Binary Files (~495 MB) | **`DATA_DIR/giveaways`** + `giveaways.json` | None (filesystem only) | Never stored in DB |
| Pageview Analytics (daily aggregate, zero PII) | `DATA_DIR/site-analytics.json` | Optional async batch mirror (`pfd_analytics_daily`) via `MYSQL_ANALYTICS_ENABLED=true` | Fire-and-forget aggregated upsert; primary file store remains authoritative |
| Future High-Concurrency Campaigns / Games | Existing JSON/PocketBase | Candidate tables in `sql/hostinger_mysql_schema.sql` (`MYSQL_CAMPAIGN_ENABLED` / `MYSQL_GAME_ENABLED`) | Unique `idempotency_key` prevents duplicate submissions |

## 2. Hostinger MySQL/MariaDB Connection Pool (`serverMysql.ts`)
Uses `mysql2` (`^3.27.0`, `mysql2/promise`) with **one shared singleton pool**:
- `waitForConnections: true`
- `connectionLimit`: `MYSQL_CONNECTION_LIMIT` (default `10`, clamped `1–50`)
- `maxIdle`: `MYSQL_MAX_IDLE` (default `5`, clamped `0–connectionLimit`)
- `idleTimeout`: `MYSQL_IDLE_TIMEOUT_MS` (default `60000`)
- `queueLimit`: `MYSQL_QUEUE_LIMIT` (default `100`, clamped `1–1000`)
- `enableKeepAlive: true`, `keepAliveInitialDelay: 0`
- `connectTimeout`: `MYSQL_CONNECT_TIMEOUT_MS` (default `10000`)
- `multipleStatements: false` (blocks stacked-query SQL injection)
- `charset: 'utf8mb4'`, `timezone: 'Z'`
- Optional TLS: `MYSQL_SSL=true` enforces `minVersion: 'TLSv1.2'`, `rejectUnauthorized: true`
- **Circuit Breaker:** Opens after 5 consecutive failures; cools down 30 seconds before half-open probe.

## 3. Feature Flags (All Default to `false`)
```env
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DATABASE_NAME
MYSQL_ENABLED=false
MYSQL_ANALYTICS_ENABLED=false
MYSQL_CAMPAIGN_ENABLED=false
MYSQL_GAME_ENABLED=false
```
Sub-flags are strictly ignored unless `MYSQL_ENABLED=true` AND `DATABASE_URL` uses `mysql:` or `mariadb:` protocol.

## 4. Schema Migration Policy
`sql/hostinger_mysql_schema.sql` is a **manual reference file** only. The application does **not** run DDL or migrations on startup. No existing PocketBase collections (`pocketbase/pb_schema.json`), `pb_data`, or production records were altered.

## 5. PocketBase Optimization Notes
- Existing `pb_schema.json` already defines unique indexes (`idx_news_articleId`, `idx_schedules_scheduleId`, `idx_campaigns_campaignId`, `idx_homepage_sections_sectionId`) and composite lookup indexes (`idx_news_status_order`, `idx_campaigns_kind`, `idx_schedules_date`).
- Read retries use bounded exponential backoff + jitter only on idempotent reads (`withPocketBaseReadRetry` in `src/lib/pocketbaseClient.ts`).
- Admin token verification is cached by SHA-256 hash (`pocketbaseAdminTokenCache`) to minimize PocketBase auth round-trips.
