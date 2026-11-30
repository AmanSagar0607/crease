import { strict as assert } from 'node:assert';
import test from 'node:test';
import { createNextCrawlerProxy } from './next-crawler.js';

const key = 'ZappaCrawler_' + 'x'.repeat(40);

function request({ url = 'https://www.example.com/products/item?email=private', method = 'GET', userAgent = 'Perplexity-User/1.0' } = {}) {
  const headers = new Map([['user-agent', userAgent]]);
  return { url, method, headers: { get: (name) => headers.get(name.toLowerCase()) ?? null } };
}

test('Next proxy collector sends privacy-minimized fetcher records through waitUntil', async () => {
  let sent;
  let scheduled;
  const collect = createNextCrawlerProxy({
    projectId: 'project-1', crawlerKey: key,
    fetchImpl: async (url, options) => { sent = { url: String(url), options }; return { ok: true }; },
  });

  assert.equal(collect(request(), { waitUntil: (promise) => { scheduled = promise; } }), true);
  await scheduled;

  assert.equal(sent.url, 'https://www.zappa.in/api/ai-crawlers');
  assert.equal(sent.options.headers['X-Zappa-Crawler-Key'], key);
  const body = JSON.parse(sent.options.body);
  assert.equal(body.requests[0].hostname, 'www.example.com');
  assert.equal(body.requests[0].path, '/products/item');
  assert.equal(body.requests[0].method, 'GET');
  assert.equal(body.requests[0].statusCode, 0);
  assert.equal(body.requests[0].userAgent, 'Perplexity-User/1.0');
  assert.equal('email' in body.requests[0], false);
  assert.match(body.requests[0].requestId, /^[0-9a-f-]{36}$/i);
});

test('Next proxy collector skips ordinary visitors, assets, API calls, and non-read methods', () => {
  const collect = createNextCrawlerProxy({ projectId: 'project-1', crawlerKey: key });
  const event = { waitUntil() { assert.fail('must not schedule telemetry'); } };
  assert.equal(collect(request({ userAgent: 'Mozilla/5.0 Chrome/154 Safari/537.36' }), event), false);
  assert.equal(collect(request({ url: 'https://www.example.com/_next/static/app.js' }), event), false);
  assert.equal(collect(request({ url: 'https://www.example.com/api/contact' }), event), false);
  assert.equal(collect(request({ method: 'POST' }), event), false);
});

test('missing credentials disable the optional collector without affecting requests', () => {
  assert.equal(createNextCrawlerProxy({})(request(), { waitUntil() { assert.fail('must not schedule telemetry'); } }), false);
});
