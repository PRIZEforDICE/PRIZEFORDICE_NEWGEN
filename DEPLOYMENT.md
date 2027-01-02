# DEPLOYMENT.md — Staged Deployment & Activation Guide

> **Production Gate:** **Do NOT deploy to `prizefordice.com` without explicit owner approval.** All changes in this release were built and verified strictly in the development environment.

## 1. Environment Variables Checklist (`.env.example`)
Keep all database/secret variables **server-side only** (never prefix with `VITE_`):
- Existing required vars: `DATA_DIR`, `APP_URL`, `PUBLIC_SITE_URL`, `ADMIN_ACCESS_KEY`, `ADMIN_SESSION_SECRET`, `MEMBER_SESSION_SECRET`, `CMS_SYNC_SECRET`, `VITE_POCKETBASE_URL`
- New optional MySQL vars (safe defaults keep MySQL OFF):
  ```env
  MYSQL_ENABLED=false
  MYSQL_ANALYTICS_ENABLED=false
  MYSQL_CAMPAIGN_ENABLED=false
  MYSQL_GAME_ENABLED=false
  DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DATABASE_NAME
  MYSQL_CONNECTION_LIMIT=10
  MYSQL_MAX_IDLE=5
  MYSQL_QUEUE_LIMIT=100
  MYSQL_CONNECT_TIMEOUT_MS=10000
  MYSQL_QUERY_TIMEOUT_MS=8000
  MYSQL_IDLE_TIMEOUT_MS=60000
  MYSQL_SSL=false
  MAX_CONCURRENT_API_REQUESTS=500
  ```

## 2. Pre-Deploy Verification Checklist
1. `npm run lint` (`tsc --noEmit`) passes with 0 errors.
2. `npm run build` succeeds and generates `dist/` (excluding `dist/GiveAway`) + `server.bundle.mjs`.
3. `npx --yes tsx --test serverInfrastructure.test.ts src/utils/giveawayCatalogSync.test.ts src/utils/upcomingSchedule.test.ts` passes (`20/20`).
4. `npm audit --omit=dev` reports `0 vulnerabilities`.
5. Confirm Hostinger `DATA_DIR` points to a persistent folder **outside** the overwritten deploy directory so GiveAway files (~495 MB) are never re-synced or lost.

## 3. Optional Future MySQL Activation (Only After Approval)
1. Create a least-privilege MariaDB/MySQL user in Hostinger hPanel.
2. Manually run `sql/hostinger_mysql_schema.sql` against your staging/production database.
3. Configure `DATABASE_URL` and set `MYSQL_ENABLED=true` (keep sub-flags `false` until verified).
4. Restart the Node.js app and check `GET /backend/health/ready` (`dependencies.mysql === "connected"`) and authenticated `GET /backend/admin/metrics`.
5. Enable `MYSQL_ANALYTICS_ENABLED=true` first and monitor `stats.failedQueries` / `circuitState`.
6. **Instant Rollback:** Set `MYSQL_ENABLED=false` and restart.
