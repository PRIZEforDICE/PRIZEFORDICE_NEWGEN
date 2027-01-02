# PERFORMANCE.md — Measured Performance Audit & Optimizations

> All numbers below are **real measurements** captured in this development container (`Node.js v22.24.0`, `http://127.0.0.1:3000`). No Lighthouse scores, real-user Core Web Vitals, or production throughput claims were fabricated.

## 1. Optimization Implemented: GiveAway Listing Single-Flight RAM Cache
**Root Cause:** `GET /backend/giveaways` and `GET /backend/giveaway/:slug` executed `fs.readdir` + `fs.stat` on disk on every incoming request with no coalescing. Under 100 concurrent requests, disk I/O blocked the event loop and pushed even `/backend/health/live` P95 latency above 1,100 ms.

**Fix:** Added a 5-second server-side RAM cache (`buildSerializedPayload` with pre-compressed Brotli + Gzip + ETag) + `SingleFlightGroup` deduplication in `server.ts`, immediately invalidated on every `writeGiveawayCatalogState` or upstream sync change. Zero change to GiveAway files or UI.

## 2. Measured Before vs After (`node scripts/local-load-test.mjs`)
Mixed workload across 6 routes (`health/live`, `health/ready`, `cms/version`, `status`, `giveaways`, `/`):

| Concurrency | Requests | Before GiveAway P50 | After GiveAway P50 | Improvement | Before GiveAway P95 | After GiveAway P95 | Improvement | Error Rate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 120 | 157.02 ms | **41.35 ms** | **-73.7%** | 1,176.67 ms | **114.88 ms** | **-90.2%** | 0% |
| 25 | 250 | 196.17 ms | **32.35 ms** | **-83.5%** | 220.04 ms | **56.75 ms** | **-74.2%** | 0% |
| 50 | 300 | 317.71 ms | **51.93 ms** | **-83.7%** | 651.86 ms | **255.98 ms** | **-60.7%** | 0% |
| 100 | 400 | 544.56 ms | **87.23 ms** | **-84.0%** | 1,186.60 ms | **1,110.98 ms** | -6.4%* | 0% |

*At 100 concurrent in development mode, the remaining tail latency comes from **Vite dev middleware transforming `/` HTML on every request** (624.96 ms P50 on `/`), which does not occur in production builds (`dist/index.html` + SSR cache).

## 3. Build Output Audit (`dist/assets/`, total `2.8 MB` uncompressed)
Largest chunks measured from real `vite build` output:
- `index-*.css`: `463 KB`
- `index-*.js`: `417 KB`
- `vendor-react-*.js`: `205 KB`
- `AdminBlockManagers-*.js` (lazy-loaded admin only): `200 KB`
- `cmsStore-*.js`: `147 KB`
- `vendor-motion-*.js`: `127 KB`
- `DiceTubeApp-*.js` (lazy-loaded): `100 KB`
- `server.bundle.mjs`: `1.1 MB`
- Note: `dist/GiveAway` is excluded automatically during build via `exclude-giveaway-from-dist` plugin so ~472 MB of binaries are never duplicated into `dist/`.

## 4. Remaining Optimization Opportunities (Not Applied to Preserve UI 100%)
- **Google Fonts:** `index.html` requests 13 font families asynchronously (`media="print" onload`). Trimming unused display families (after owner visual review) will reduce mobile bandwidth and font-swap overhead.
- **Unmeasured Targets:** Lighthouse Performance (95–100), real-device INP/LCP/CLS on iPhone Safari / Android Chrome / iPad over 4G/5G, and real Hostinger production load tests require an isolated production-like staging host and were **not** simulated.
