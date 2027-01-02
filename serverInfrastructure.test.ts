import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCircuitBreaker,
  isValidMysqlUrl,
  parseMysqlConfig,
  sanitizeMysqlErrorCode,
} from './serverMysql';
import {
  ConcurrencyGate,
  IdempotencyStore,
  SingleFlightGroup,
  SlidingWindowRateLimiter,
  computeBackoffWithJitterMs,
} from './serverTrafficGuard';
import { computePercentile } from './serverMetrics';

test('parseMysqlConfig defaults all feature flags to false when env is unset', () => {
  const cfg = parseMysqlConfig({});
  assert.equal(cfg.flags.enabled, false);
  assert.equal(cfg.flags.analyticsEnabled, false);
  assert.equal(cfg.flags.campaignEnabled, false);
  assert.equal(cfg.flags.gameEnabled, false);
  assert.equal(cfg.configured, false);
  assert.equal(cfg.connectionLimit, 10);
  assert.equal(cfg.maxIdle, 5);
  assert.equal(cfg.queueLimit, 100);
});

test('parseMysqlConfig gates sub-flags behind MYSQL_ENABLED and clamps pool limits', () => {
  const disabledParent = parseMysqlConfig({
    MYSQL_ENABLED: 'false',
    MYSQL_ANALYTICS_ENABLED: 'true',
    DATABASE_URL: 'mysql://user:pass@localhost:3306/appdb',
  });
  assert.equal(disabledParent.flags.analyticsEnabled, false);

  const clamped = parseMysqlConfig({
    MYSQL_ENABLED: 'true',
    MYSQL_ANALYTICS_ENABLED: 'true',
    DATABASE_URL: 'mysql://user:pass@localhost:3306/appdb',
    MYSQL_CONNECTION_LIMIT: '999',
    MYSQL_MAX_IDLE: '99',
    MYSQL_QUEUE_LIMIT: '5000',
  });
  assert.equal(clamped.configured, true);
  assert.equal(clamped.flags.analyticsEnabled, true);
  assert.equal(clamped.connectionLimit, 50);
  assert.equal(clamped.maxIdle, 50);
  assert.equal(clamped.queueLimit, 1000);
});

test('isValidMysqlUrl accepts mysql/mariadb only and rejects unsafe schemes', () => {
  assert.equal(isValidMysqlUrl('mysql://user:pass@127.0.0.1:3306/db'), true);
  assert.equal(isValidMysqlUrl('mariadb://user:pass@127.0.0.1:3306/db'), true);
  assert.equal(isValidMysqlUrl('http://example.com'), false);
  assert.equal(isValidMysqlUrl('postgres://user:pass@host/db'), false);
  assert.equal(isValidMysqlUrl(''), false);
});

test('sanitizeMysqlErrorCode strips credentials and arbitrary messages', () => {
  assert.equal(sanitizeMysqlErrorCode({ code: 'ECONNREFUSED' }), 'ECONNREFUSED');
  assert.equal(
    sanitizeMysqlErrorCode(new Error('Access denied for mysql://secret:pass@db/app')),
    'MYSQL_QUERY_ERROR'
  );
  assert.equal(sanitizeMysqlErrorCode(new Error('query timeout exceeded')), 'MYSQL_TIMEOUT');
});

test('circuit breaker opens after threshold and transitions to half-open after cooldown', () => {
  const cb = createCircuitBreaker({ failureThreshold: 2, resetTimeoutMs: 5000 });
  assert.equal(cb.getState(1000), 'closed');
  assert.equal(cb.canExecute(1000), true);

  cb.recordFailure(1000);
  assert.equal(cb.getState(1000), 'closed');

  cb.recordFailure(2000);
  assert.equal(cb.getState(2000), 'open');
  assert.equal(cb.canExecute(3000), false);

  assert.equal(cb.getState(7000), 'half-open');
  assert.equal(cb.canExecute(7000), true);

  cb.recordSuccess();
  assert.equal(cb.getState(7000), 'closed');
  assert.equal(cb.getConsecutiveFailures(), 0);
});

test('SingleFlightGroup deduplicates concurrent work for the same key', async () => {
  const sf = new SingleFlightGroup<number>();
  let calls = 0;
  const work = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 20));
    return 42;
  };
  const results = await Promise.all([
    sf.run('k1', work),
    sf.run('k1', work),
    sf.run('k1', work),
  ]);
  assert.deepEqual(results, [42, 42, 42]);
  assert.equal(calls, 1);
  assert.equal(sf.activeCount, 0);
});

test('SlidingWindowRateLimiter enforces limits and computes retryAfterSec', () => {
  const limiter = new SlidingWindowRateLimiter(100, 10_000);
  assert.equal(limiter.check('ip:1', 2, 10_000, 1000).allowed, true);
  assert.equal(limiter.check('ip:1', 2, 10_000, 2000).allowed, true);
  const blocked = limiter.check('ip:1', 2, 10_000, 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.equal(blocked.retryAfterSec, 8);
  assert.equal(limiter.check('ip:1', 2, 10_000, 11_001).allowed, true);
});

test('ConcurrencyGate enforces maxConcurrent and rejects overflow queue', async () => {
  const gate = new ConcurrencyGate(1, 1);
  let releaseFirst!: () => void;
  const p1 = gate.run(
    () =>
      new Promise<string>((resolve) => {
        releaseFirst = () => resolve('first');
      })
  );
  const p2 = gate.run(async () => 'second');
  await assert.rejects(() => gate.run(async () => 'third'), /OVERLOAD_QUEUE_FULL/);
  releaseFirst();
  assert.deepEqual(await Promise.all([p1, p2]), ['first', 'second']);
  assert.equal(gate.stats.active, 0);
  assert.equal(gate.stats.queued, 0);
});

test('computeBackoffWithJitterMs stays bounded and deterministic with supplied random', () => {
  assert.equal(computeBackoffWithJitterMs(0, 200, 5000, 0), 100);
  assert.equal(computeBackoffWithJitterMs(0, 200, 5000, 1), 200);
  assert.equal(computeBackoffWithJitterMs(10, 200, 1000, 1), 1000);
});

test('IdempotencyStore returns cached entry until expiry', () => {
  const store = new IdempotencyStore(10, 5000);
  store.set('req-1', 201, { ok: true }, 5000, 1000);
  assert.deepEqual(store.get('req-1', 2000), { status: 201, body: { ok: true } });
  assert.equal(store.get('req-1', 6001), null);
});

test('computePercentile calculates accurate P50/P95/P99 values', () => {
  const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  assert.equal(computePercentile([], 95), 0);
  assert.equal(computePercentile(values, 50), 50);
  assert.equal(computePercentile(values, 95), 100);
  assert.equal(computePercentile(values, 10), 10);
});
