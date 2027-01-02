/**
 * Safe local staging benchmark runner for PRIZE FOR DICE.
 * HARD SAFETY GUARD: Refuses to target non-localhost URLs (e.g. prizefordice.com)
 * so production or shared hosting is never accidentally load-tested.
 */

const BASE_URL = (process.env.LOAD_TEST_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const parsed = new URL(BASE_URL);
const isLocal =
  parsed.hostname === '127.0.0.1' ||
  parsed.hostname === 'localhost' ||
  parsed.hostname === '::1';

if (!isLocal) {
  console.error(
    `Refusing to run load test against non-local host "${parsed.hostname}". ` +
      'Run only against isolated local/staging environment.'
  );
  process.exit(1);
}

const ENDPOINTS = [
  { name: 'health_live', path: '/backend/health/live' },
  { name: 'health_ready', path: '/backend/health/ready' },
  { name: 'cms_version', path: '/backend/cms/version' },
  { name: 'status', path: '/backend/status' },
  { name: 'giveaways', path: '/backend/giveaways' },
  { name: 'home_html', path: '/' },
];

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

async function runStage(concurrency, totalRequests) {
  let cursor = 0;
  const latencies = [];
  let ok = 0;
  let errors4xx = 0;
  let errors5xx = 0;
  let networkErrors = 0;
  const perEndpoint = new Map();
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const idx = cursor;
      cursor += 1;
      if (idx >= totalRequests) return;
      const target = ENDPOINTS[idx % ENDPOINTS.length];
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${target.path}`, {
          headers: { 'Accept-Encoding': 'br, gzip' },
        });
        await res.arrayBuffer();
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        const list = perEndpoint.get(target.name) || [];
        list.push(elapsed);
        perEndpoint.set(target.name, list);
        if (res.status >= 500) errors5xx += 1;
        else if (res.status >= 400) errors4xx += 1;
        else ok += 1;
      } catch {
        networkErrors += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalMs = performance.now() - startedAt;
  latencies.sort((a, b) => a - b);

  const endpointSummary = {};
  for (const [name, list] of perEndpoint.entries()) {
    list.sort((a, b) => a - b);
    endpointSummary[name] = {
      count: list.length,
      p50Ms: percentile(list, 50),
      p95Ms: percentile(list, 95),
      p99Ms: percentile(list, 99),
    };
  }

  return {
    concurrency,
    totalRequests,
    durationMs: Number(totalMs.toFixed(1)),
    rps: Number(((totalRequests / totalMs) * 1000).toFixed(1)),
    ok,
    errors4xx,
    errors5xx,
    networkErrors,
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    maxMs: latencies.length ? Number(latencies[latencies.length - 1].toFixed(2)) : 0,
    endpoints: endpointSummary,
  };
}

async function main() {
  const coldStart = await runStage(1, ENDPOINTS.length);
  const stages = [
    { concurrency: 10, totalRequests: 120 },
    { concurrency: 25, totalRequests: 250 },
    { concurrency: 50, totalRequests: 300 },
    { concurrency: 100, totalRequests: 400 },
  ];
  const results = [];
  for (const stage of stages) {
    results.push(await runStage(stage.concurrency, stage.totalRequests));
  }
  console.log(JSON.stringify({ baseUrl: BASE_URL, coldPass: coldStart, stages: results }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
