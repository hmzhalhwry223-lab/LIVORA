import http from 'k6/http';
import { check, sleep } from 'k6';

const TEST_PROJECT_REF = 'wydonesmxsfcfymiijos';
const BASE_URL = (__ENV.SUPABASE_URL || 'https://wydonesmxsfcfymiijos.supabase.co').replace(/\/$/, '');
const API_KEY = __ENV.SUPABASE_ANON_KEY;

if (!API_KEY) {
  throw new Error('SUPABASE_ANON_KEY is required. Use only the dedicated LIVORA test project key.');
}
if (!BASE_URL.includes(TEST_PROJECT_REF)) {
  throw new Error('Safety stop: this load test is restricted to the isolated LIVORA test project.');
}

const headers = {
  apikey: API_KEY,
  Authorization: `Bearer ${API_KEY}`,
  Accept: 'application/json',
};

export const options = {
  discardResponseBodies: true,
  // Conservative first pass: find a stable baseline before increasing concurrency.
  // Each VU issues two lightweight read requests in parallel, then waits 15 seconds.
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 50 },
    { duration: '45s', target: 100 },
    { duration: '45s', target: 150 },
    { duration: '60s', target: 200 },
    { duration: '60s', target: 250 },
    { duration: '60s', target: 250 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: [
      { threshold: 'rate<0.02', abortOnFail: true, delayAbortEval: '20s' },
    ],
    http_req_duration: [
      { threshold: 'p(95)<3000', abortOnFail: true, delayAbortEval: '20s' },
    ],
    checks: ['rate>0.98'],
  },
};

export default function () {
  const responses = http.batch([
    {
      method: 'GET',
      url: `${BASE_URL}/rest/v1/posts?select=id&order=created_at.desc&limit=10`,
      params: { headers, timeout: '8s', tags: { endpoint: 'feed_posts' } },
    },
    {
      method: 'GET',
      url: `${BASE_URL}/rest/v1/profiles?select=id&limit=10`,
      params: { headers, timeout: '8s', tags: { endpoint: 'public_profiles' } },
    },
  ]);

  check(responses[0], { 'posts feed returns HTTP 200': (r) => r.status === 200 });
  check(responses[1], { 'public profiles return HTTP 200': (r) => r.status === 200 });

  sleep(15);
}

export function handleSummary(data) {
  return {
    'load-test-summary.json': JSON.stringify(data, null, 2),
  };
}
