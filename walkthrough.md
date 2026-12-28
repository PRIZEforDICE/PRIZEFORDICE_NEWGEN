# Security Summary

**Reviewed Files**: 14 (backend server, galaxy module, frontend campaign/player components, dependencies)
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Oversized Request Bodies | `server.ts` | 3507 | A 15 MB JSON body limit applied to every public endpoint, allowing large anonymous requests to consume server memory. | High | Fixed | Reduced the global JSON limit to 2 MB and kept 15 MB strictly for authenticated `/backend/admin/cms` and `/backend/cms/relay` routes. |
| Outbound Media Proxy Safety | `server.ts` | 3558 | The `/uploads` and logo proxy fallbacks did not block private/internal host addresses, enforce redirect limits, cap streamed response bytes, or coalesce concurrent misses. | High | Fixed | Added private/loopback host filtering, `redirect: 'error'`, streaming byte limits, in-flight request coalescing, and a bounded 60-second negative cache. |
| Rate-Limit IP Spoofing | `serverGalaxy.ts` | 293 | Raw forwarding headers (`CF-Connecting-IP`, `X-Real-IP`, `X-Forwarded-For`) were trusted ahead of Express's resolved IP, allowing callers to bypass Little Galaxy rate limits. | Medium | Fixed | Updated `getClientIp` to rely on Express-resolved `req.ip` (respecting `trust proxy`) and `req.socket.remoteAddress`. |
| Unverified Iframe Messaging | `src/components/fansub/FansubPage.tsx` | 798 | `postMessage` used a wildcard target origin and substring matching (`includes('youtube.com')`) for incoming player messages. | Medium | Fixed | Restricted outgoing messages to the iframe's HTTPS origin and validated incoming messages by exact HTTPS hostname allowlist plus `event.source` match. |
| Stream Exhaustion Risk | `server.ts` | 2742 | `/HNY2027` live streams had a global cap (2,200) without a per-IP limit, allowing one client to occupy all stream slots. | Medium | Fixed | Added a per-IP limit of 16 concurrent SSE streams with guaranteed cleanup in `finally`. |
| Weak New Admin Key Floor | `server.ts` | 7378 | First-run admin key setup allowed keys as short as 4 characters. | Low | Fixed | Raised the minimum length for newly claimed admin keys to 8 characters without affecting already-claimed keys on login. |
| Missing Endpoint Limit & Error Codes | `server.ts` | 8891, 9464 | `POST /backend/mcp` lacked per-IP rate limiting, and malformed/oversized JSON requests returned HTTP 500 instead of 400/413. | Low | Fixed | Added a 60 req/min per-IP rate limit on `/backend/mcp` and accurate 400/413 responses in the terminal error handler. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Transport & Response Headers | `server.ts` | Disabled `X-Powered-By`, kept `nosniff`, `Referrer-Policy`, and `Permissions-Policy`, and sent HSTS on HTTPS requests. |
| Admin & Member Auth | `server.ts` | Protected routes verify server-signed tokens and roles; secrets remain in server `process.env`. |
| High-Traffic Resilience | `server.ts`, `src/components/WithDiceWithLoveSection.tsx` | Added 5-second coalesced caching on `/backend/status`, paused background-tab countdown timers, and jittered campaign reveal fetches. |
| Dependencies | `package.json`, `bun.lock` | `bun audit` checked 763 packages with 0 vulnerabilities found. |

## PoC Verification

### 1. Oversized Public JSON Body Rejection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Resource exhaustion via large public request body |
| Impact | High |
| Affected File | `server.ts:3507` |
| Test Scenario | Sending a >2 MB JSON payload to a public route such as `POST /backend/mcp` or `POST /backend/contact`. |

#### How It Was Fixed
Scoped the 15 MB parser exclusively to `/backend/admin/cms` and `/backend/cms/relay`, set the global JSON parser to 2 MB, and mapped parser size errors to HTTP `413`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | A 5 MB JSON request arrives at `POST /backend/contact` | Bypasses the `/backend/admin/cms` and `/backend/cms/relay` 15 MB parser |
| 2 | Hits global `express.json({ limit: '2mb' })` | Parser rejects payload before route execution |
| 3 | Terminal error handler catches `entity.too.large` | Returns HTTP `413` `{ error: "PAYLOAD_TOO_LARGE" }` cleanly |

#### Conclusion
**Fix Verified** - Public routes cannot be forced to buffer 15 MB JSON bodies in memory.

### 2. Rate-Limit Header Spoofing on Little Galaxy
#### Summary
| Field | Value |
|---|---|
| Issue Type | Rate-limit bypass via spoofed client IP headers |
| Impact | Medium |
| Affected File | `serverGalaxy.ts:293` |
| Test Scenario | Repeated requests sending randomized `X-Forwarded-For` / `CF-Connecting-IP` headers. |

#### How It Was Fixed
Removed direct reads of raw forwarding headers in `getClientIp`, using Express's `trust proxy`-resolved `req.ip` instead.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives with forged `CF-Connecting-IP: 203.0.113.99` | Header is ignored by `getClientIp` |
| 2 | `getClientIp(req)` returns `req.ip` | Consistent client IP derived by Express |
| 3 | `checkRateLimit(key, ...)` tracks requests under true bucket | Repeated floods receive HTTP `429` |

#### Conclusion
**Fix Verified** - Rotating spoofed IP headers no longer creates fresh rate-limit buckets.

### 3. Strict YouTube Iframe Messaging Validation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Loose cross-window message origin validation |
| Impact | Medium |
| Affected File | `src/components/fansub/FansubPage.tsx:798` |
| Test Scenario | A `message` event with origin `https://evil-youtube.com` or from another window. |

#### How It Was Fixed
Added an `event.source === iframeRef.current?.contentWindow` check and exact HTTPS hostname allowlist, and replaced wildcard `targetOrigin` with the iframe's actual HTTPS origin.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged message arrives from `https://evil-youtube.com` | Fails `event.source` check and hostname allowlist check |
| 2 | Handler returns immediately before parsing payload | Untrusted data never updates playback state |

#### Conclusion
**Fix Verified** - Only the embedded HTTPS YouTube player iframe can deliver playback timing messages.
