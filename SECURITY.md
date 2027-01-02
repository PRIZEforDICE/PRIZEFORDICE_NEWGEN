# SECURITY.md — Security Audit & Hardening Summary

## 1. Dependency Vulnerability Remediation (Verified)
Upgraded overrides in `package.json` and synchronized `package-lock.json`:
- `minimatch`: `11.0.18` → **`11.0.33`** (resolves GHSA-p9q2-3w37-w9wr & GHSA-69rp-mmxg-f33g; requirement: `>= 11.0.25`)
- `@isaacs/nonrecursive-glob-match`: `1.1.9` → **`1.1.15`** (resolves GHSA-69rp-mmxg-f33g; requirement: `>= 1.1.13`)
- Added `mysql2`: **`3.27.0`**
- Verification: `npm audit` and `npm audit --omit=dev` both report **`found 0 vulnerabilities`**.

## 2. Server-Side Safeguards Verified
- **Secrets Boundary:** `DATABASE_URL` and all `MYSQL_*` flags exist strictly server-side (`process.env`, documented as empty/false placeholders in `.env.example`), never prefixed with `VITE_`, never sent to the browser, and never logged.
- **SQL Injection Protection:** `serverMysql.ts` uses `pool.execute(sql, params)` prepared statements exclusively and sets `multipleStatements: false`. `sanitizeMysqlErrorCode` strips credentials and raw messages from errors.
- **HTTP Hardening Headers:** `x-powered-by` disabled; global `X-Content-Type-Options: nosniff`, `X-DNS-Prefetch-Control: off`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and HSTS (`max-age=31536000; includeSubDomains`) over HTTPS. (`X-Frame-Options` is intentionally not forced globally on HTML so embedded preview iframes continue to work.)
- **Authentication & Authorization:**
  - `GET /backend/admin/metrics` is protected by `requireAdminRole` (verified unauthenticated callers receive `HTTP 401`).
  - Public probes (`GET /backend/health/live`, `GET /backend/health/ready`) expose zero credentials, database URLs, or internal filesystem paths.
- **Rate Limiting & Overload Protection:** Per-IP sliding-window rate limits on auth, uploads, comments, pageviews, client errors, and MCP endpoints; `ConcurrencyGate` caps active non-health `/backend/*` requests (`MAX_CONCURRENT_API_REQUESTS`, default `500`) returning `503` + `Retry-After: 2` under extreme bursts.
- **Path Traversal & File Confinement:** GiveAway and upload handlers validate slugs (`SAFE_GIVEAWAY_SLUG_RE`), `path.basename`, and resolved `startsWith(baseDir + path.sep)` boundaries.
- **Frontend Safety:** Zero destructive modifications to auth flows, cookies, PocketBase rules, or existing user data.
