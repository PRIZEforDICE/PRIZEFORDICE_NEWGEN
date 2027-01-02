# LOAD_TEST_REPORT.md — Local Isolated Staging Benchmark

> **Production Safety Guarantee:** High-traffic testing was strictly executed against **`http://127.0.0.1:3000`** only. `scripts/local-load-test.mjs` hard-refuses any non-localhost host, so `prizefordice.com` was never load-tested.

## 1. Environment
- Host: Isolated AI Studio dev container (`Node.js v22.24.0`, `tsx server.ts` dev mode with Vite middleware)
- Workload: Mixed round-robin HTTP GET across `/backend/health/live`, `/backend/health/ready`, `/backend/cms/version`, `/backend/status`, `/backend/giveaways`, and `/` with `Accept-Encoding: br, gzip`
- Total requests per full run: `1,076` (`6` cold + `120` + `250` + `300` + `400`)

## 2. Real Measured Results (After GiveAway Single-Flight RAM Cache)
| Stage | Concurrency | Requests | Duration | Measured RPS | Success | 4xx/5xx/Net | Overall P50 | Overall P95 | Overall P99 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Cold pass | 1 | 6 | 320.3 ms | 18.7 | 6/6 (100%) | 0/0/0 | 12.97 ms | 131.66 ms | 131.66 ms |
| Stage 1 | 10 | 120 | 1,796.0 ms | 66.8 | 120/120 (100%) | 0/0/0 | 43.83 ms | 841.78 ms | 1,093.20 ms |
| Stage 2 | 25 | 250 | 764.8 ms | **326.9** | 250/250 (100%) | 0/0/0 | **37.06 ms** | **247.45 ms** | **269.58 ms** |
| Stage 3 | 50 | 300 | 989.4 ms | **303.2** | 300/300 (100%) | 0/0/0 | **61.96 ms** | **503.76 ms** | **766.18 ms** |
| Stage 4 | 100 | 400 | 1,240.6 ms | **322.4** | 400/400 (100%) | 0/0/0 | **96.96 ms** | **1,081.81 ms** | **1,150.12 ms** |

## 3. Capacity Assessment & Hosting Limitations (Honest Evaluation)
- **Maximum Tested Capacity (Dev Container):** `100` concurrent requests sustained at **`~322 RPS`** with **`100%` HTTP 200 success rate** (`0` errors).
- **Safe Operating Capacity Estimate (Single Hostinger Node.js Process):** Approximately **100–300 RPS** for cached JSON/HTML endpoints (higher when CDN `hcdn` absorbs static assets & cached media). **We cannot guarantee 1,000–50,000 concurrent users on a single shared Hostinger Node.js process** without isolated staging benchmarks on the actual target Hostinger plan.
- **Known Hostinger Shared/Managed Constraints:**
  - `lsnode` idle sleep (`no request in 300 seconds, exit.`) causes cold-start spikes on first request after idle.
  - No native horizontal auto-scaling or multi-region load balancing on standard shared plans.
  - Disk IOPS / Entry Processes / MySQL `max_user_connections` are plan-capped and unavailable via Node.js runtime APIs (reported as `'unavailable'` in `/backend/admin/metrics`).
- **Roadmap for 10,000–50,000 Concurrent Users (Future Only, No Unapproved Paid Services):**
  1. Place full-page CDN edge caching (e.g., Cloudflare Free/Pro) in front of static assets & public read-only APIs.
  2. Offload large binary GiveAway downloads (~409 MB ZIP) to object storage + CDN.
  3. Move Node.js backend + MySQL to dedicated horizontally scalable containers/VPS with load balancing and read replicas once traffic justifies cost.
