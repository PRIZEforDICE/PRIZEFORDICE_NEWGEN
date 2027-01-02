import os from 'os';
import { monitorEventLoopDelay } from 'perf_hooks';
import type { NextFunction, Request, Response } from 'express';

const LATENCY_RING_SIZE = 512;
const RPS_WINDOW_SECONDS = 60;

export function computePercentile(sorted: ReadonlyArray<number>, percentile: number): number {
  if (sorted.length === 0) return 0;
  const clamped = Math.max(0, Math.min(100, percentile));
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((clamped / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 100) / 100;
}

export interface ServerMetricsSnapshot {
  collectedAt: string;
  uptimeSec: number;
  requests: {
    total: number;
    inFlight: number;
    rpsLast60s: number;
    status2xx: number;
    status3xx: number;
    status4xx: number;
    status5xx: number;
    errorRate5xxPercent: number;
  };
  latencyMs: {
    sampleSize: number;
    p50: number;
    p95: number;
    p99: number;
  };
  eventLoopLagMs: {
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
  memoryMb: {
    rss: number;
    heapUsed: number;
    heapTotal: number;
    external: number;
  };
  system: {
    nodeVersion: string;
    platform: string;
    cpuCount: number;
    loadAvg1m: number | null;
    loadAvg5m: number | null;
    diskIops: 'unavailable';
    networkBandwidth: 'unavailable';
  };
}

export class ServerMetricsCollector {
  private readonly latencySamples = new Float64Array(LATENCY_RING_SIZE);
  private latencyCount = 0;
  private latencyCursor = 0;

  private readonly secBuckets = new Int32Array(RPS_WINDOW_SECONDS);
  private readonly secBucketEpoch = new Int32Array(RPS_WINDOW_SECONDS);

  private totalRequests = 0;
  private inFlight = 0;
  private status2xx = 0;
  private status3xx = 0;
  private status4xx = 0;
  private status5xx = 0;

  private readonly loopDelay = monitorEventLoopDelay({ resolution: 20 });

  constructor() {
    this.loopDelay.enable();
  }

  record(durationMs: number, statusCode: number, nowMs = Date.now()): void {
    this.totalRequests += 1;
    if (statusCode >= 500) this.status5xx += 1;
    else if (statusCode >= 400) this.status4xx += 1;
    else if (statusCode >= 300) this.status3xx += 1;
    else this.status2xx += 1;

    this.latencySamples[this.latencyCursor] = durationMs;
    this.latencyCursor = (this.latencyCursor + 1) % LATENCY_RING_SIZE;
    if (this.latencyCount < LATENCY_RING_SIZE) {
      this.latencyCount += 1;
    }

    const sec = Math.floor(nowMs / 1000);
    const slot = sec % RPS_WINDOW_SECONDS;
    if (this.secBucketEpoch[slot] !== sec) {
      this.secBucketEpoch[slot] = sec;
      this.secBuckets[slot] = 1;
    } else {
      this.secBuckets[slot] += 1;
    }
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction): void => {
      // Skip SSE streams so long-lived connections do not skew API latency percentiles
      if (req.path === '/backend/cms/stream' || req.path === '/backend/campaigns/with-dice-with-love/stream') {
        next();
        return;
      }
      const start = process.hrtime.bigint();
      this.inFlight += 1;
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        this.inFlight = Math.max(0, this.inFlight - 1);
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
        this.record(elapsedMs, res.statusCode);
      };
      res.once('finish', done);
      res.once('close', done);
      next();
    };
  }

  getInFlight(): number {
    return this.inFlight;
  }

  getEventLoopLagP99Ms(): number {
    return Math.round((this.loopDelay.percentile(99) / 1_000_000) * 100) / 100;
  }

  getSnapshot(nowMs = Date.now()): ServerMetricsSnapshot {
    const sampleArr = new Array<number>(this.latencyCount);
    for (let i = 0; i < this.latencyCount; i += 1) {
      sampleArr[i] = this.latencySamples[i];
    }
    sampleArr.sort((a, b) => a - b);

    const nowSec = Math.floor(nowMs / 1000);
    let requestsLast60s = 0;
    for (let i = 0; i < RPS_WINDOW_SECONDS; i += 1) {
      if (nowSec - this.secBucketEpoch[i] < RPS_WINDOW_SECONDS) {
        requestsLast60s += this.secBuckets[i];
      }
    }

    const mem = process.memoryUsage();
    const loads = os.loadavg();
    const toMb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;
    const nsToMs = (ns: number) => Math.round((ns / 1_000_000) * 100) / 100;

    return {
      collectedAt: new Date(nowMs).toISOString(),
      uptimeSec: Math.round(process.uptime()),
      requests: {
        total: this.totalRequests,
        inFlight: this.inFlight,
        rpsLast60s: Math.round((requestsLast60s / RPS_WINDOW_SECONDS) * 100) / 100,
        status2xx: this.status2xx,
        status3xx: this.status3xx,
        status4xx: this.status4xx,
        status5xx: this.status5xx,
        errorRate5xxPercent:
          this.totalRequests > 0
            ? Math.round((this.status5xx / this.totalRequests) * 10_000) / 100
            : 0,
      },
      latencyMs: {
        sampleSize: this.latencyCount,
        p50: computePercentile(sampleArr, 50),
        p95: computePercentile(sampleArr, 95),
        p99: computePercentile(sampleArr, 99),
      },
      eventLoopLagMs: {
        p50: nsToMs(this.loopDelay.percentile(50)),
        p95: nsToMs(this.loopDelay.percentile(95)),
        p99: nsToMs(this.loopDelay.percentile(99)),
        max: nsToMs(this.loopDelay.max),
      },
      memoryMb: {
        rss: toMb(mem.rss),
        heapUsed: toMb(mem.heapUsed),
        heapTotal: toMb(mem.heapTotal),
        external: toMb(mem.external),
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        cpuCount: os.cpus().length,
        loadAvg1m: Number.isFinite(loads[0]) ? Math.round(loads[0] * 100) / 100 : null,
        loadAvg5m: Number.isFinite(loads[1]) ? Math.round(loads[1] * 100) / 100 : null,
        diskIops: 'unavailable',
        networkBandwidth: 'unavailable',
      },
    };
  }

  destroy(): void {
    try {
      this.loopDelay.disable();
    } catch {
      // ignore
    }
  }
}

export const serverMetrics = new ServerMetricsCollector();
