import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.SUPABASE_URL || 'https://wydonesmxsfcfymiijos.supabase.co').replace(/\/$/, '');
const API_KEY = __ENV.SUPABASE_ANON_KEY;

if (!API_KEY) {
  throw new Error('SUPABASE_ANON_KEY is required. Use only the dedicated LIVORA test project key.');
}

const headers = {
  apikey: API_KEY,
  Authorization: `Bearer ${API_KEY}`,
  Accept: 'application/json',
};

export const options = {
  discardResponseBodies: true,
  stages: [
    { duration: '30s', target: 100 },
    { duration: '30s', target: 500 },
    { duration: '30s', target: 1000 },
    { duration: '45s', target: 1500 },
    { duration: '45s', target: 2500 },
    { duration: '60s', target: 2500 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: [
      { threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '20s' },
    ],
    http_req_duration: [
      { threshold: 'p(95)<2500', abortOnFail: true, delayAbortEval: '20s' },
    ],
  },
};

export default function () {
  const responses = http.batch([
    {
      method: 'GET',
      url: `${BASE_URL}/rest/v1/posts?select=id&order=created_at.desc&limit=10`,
      params: { headers, tags: { endpoint: 'feed_posts' } },
    },
    {
      method: 'GET',
      url: `${BASE_URL}/rest/v1/profiles?select=id&limit=10`,
      params: { headers, tags: { endpoint: 'public_profiles' } },
    },
  ]);

  check(responses[0], { 'posts feed returns HTTP 200': (r) => r.status === 200 });
  check(responses[1], { 'public profiles return HTTP 200': (r) => r.status === 200 });

  // One feed/profile refresh cycle every ~10 seconds per simulated viewer.
  // This run validates the isolated project after the anonymous RLS grant correction.
  sleep(10);
}

export function handleSummary(data) {
  return {
    'load-test-summary.json': JSON.stringify(data, null, 2),
  };
}
