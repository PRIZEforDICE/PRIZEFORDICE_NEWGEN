/**
 * High-traffic protection primitives (zero external dependencies).
 * Designed to protect shared Hostinger / Node.js runtimes from stampedes, bursts, and duplicate writes.
 */

export class SingleFlightGroup<T> {
  private readonly inFlight = new Map<string, Promise<T>>();

  async run(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) {
      return existing;
    }
    const task = fn().finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, task);
    return task;
  }

  get activeCount(): number {
    return this.inFlight.size;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, { timestamps: number[]; expiresAt: number }>();
  private lastPruneAt = 0;

  constructor(
    private readonly maxKeys = 10_000,
    private readonly pruneIntervalMs = 60_000
  ) {}

  check(key: string, maxRequests: number, windowMs: number, now = Date.now()): RateLimitResult {
    if (now - this.lastPruneAt >= this.pruneIntervalMs || this.buckets.size > this.maxKeys) {
      this.prune(now);
    }

    const bucket = this.buckets.get(key);
    const cutoff = now - windowMs;
    const recent = bucket ? bucket.timestamps.filter((ts) => ts > cutoff) : [];

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      this.buckets.set(key, { timestamps: recent, expiresAt: now + windowMs });
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    recent.push(now);
    this.buckets.set(key, { timestamps: recent, expiresAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSec: 0,
    };
  }

  prune(now = Date.now()): void {
    this.lastPruneAt = now;
    for (const [key, entry] of this.buckets.entries()) {
      if (entry.expiresAt <= now) {
        this.buckets.delete(key);
      }
    }
    while (this.buckets.size > this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }
  }

  get size(): number {
    return this.buckets.size;
  }
}

export class ConcurrencyGate {
  private active = 0;
  private readonly waiters: Array<() => void> = [];

  constructor(
    private readonly maxConcurrent: number,
    private readonly maxQueue = 128
  ) {}

  tryAcquire(): { release: () => void } | null {
    if (this.active < this.maxConcurrent) {
      this.active += 1;
      let released = false;
      return {
        release: () => {
          if (released) return;
          released = true;
          this.active -= 1;
          const next = this.waiters.shift();
          if (next) next();
        },
      };
    }
    return null;
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      if (this.waiters.length >= this.maxQueue) {
        throw Object.assign(new Error('OVERLOAD_QUEUE_FULL'), { code: 'OVERLOAD_QUEUE_FULL' });
      }
      await new Promise<void>((resolve) => {
        this.waiters.push(resolve);
      });
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.waiters.shift();
      if (next) next();
    }
  }

  get stats() {
    return {
      active: this.active,
      queued: this.waiters.length,
      maxConcurrent: this.maxConcurrent,
      maxQueue: this.maxQueue,
    };
  }
}

export function computeBackoffWithJitterMs(
  attempt: number,
  baseDelayMs = 200,
  maxDelayMs = 5_000,
  randomValue = Math.random()
): number {
  const safeAttempt = Math.max(0, Math.min(10, attempt));
  const exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, safeAttempt));
  const boundedRandom = Math.max(0, Math.min(1, randomValue));
  return Math.round(exp * (0.5 + boundedRandom * 0.5));
}

export class IdempotencyStore {
  private readonly entries = new Map<string, { status: number; body: unknown; expiresAt: number }>();

  constructor(private readonly maxEntries = 2000, private readonly defaultTtlMs = 10 * 60_000) {}

  get(key: string, now = Date.now()): { status: number; body: unknown } | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.entries.delete(key);
      return null;
    }
    return { status: entry.status, body: entry.body };
  }

  set(key: string, status: number, body: unknown, ttlMs = this.defaultTtlMs, now = Date.now()): void {
    if (this.entries.size >= this.maxEntries) {
      for (const [k, v] of this.entries.entries()) {
        if (v.expiresAt <= now) this.entries.delete(k);
      }
      while (this.entries.size >= this.maxEntries) {
        const oldestKey = this.entries.keys().next().value;
        if (oldestKey === undefined) break;
        this.entries.delete(oldestKey);
      }
    }
    this.entries.set(key, { status, body, expiresAt: now + ttlMs });
  }
}
