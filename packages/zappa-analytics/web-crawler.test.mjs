import { strict as assert } from 'node:assert';
import test from 'node:test';
import { createWebCrawlerCollector } from './web-crawler.js';

const key = 'ZappaCrawler_' + 'x'.repeat(40);
const request = (overrides = {}) => ({
  url: 'https://www.example.com/about?private=value',
  method: 'GET',
  headers: { get: (name) => name.toLowerCase() === 'user-agent' ? 'Mozilla/5.0 (compatible; OAI-SearchBot/1.4)' : null },
  ...overrides,
});

test('web collector schedules privacy-minimized crawler reports using a host callback', async () => {
  let sent;
  const tasks = [];
  const collect = createWebCrawlerCollector({
    projectId: 'project-1', crawlerKey: key,
    fetchImpl: async (url, options) => { sent = { url: String(url), options }; return { status: 202 }; },
  });

  assert.equal(collect(request(), (task) => tasks.push(task)), true);
  assert.equal(tasks.length, 1);
  await tasks[0];

  assert.equal(sent.url, 'https://www.zappa.in/api/ai-crawlers');
  const body = JSON.parse(sent.options.body);
  assert.equal(body.requests[0].hostname, 'www.example.com');
  assert.equal(body.requests[0].path, '/about');
  assert.equal(body.requests[0].statusCode, 0);
  assert.equal(body.requests[0].userAgent, 'Mozilla/5.0 (compatible; OAI-SearchBot/1.4)');
  assert.equal('private' in body.requests[0], false);
});

test('web collector reports safe diagnostics for missing config and API failures', async () => {
  const diagnostics = [];
  const disabled = createWebCrawlerCollector({ onDiagnostic: (value) => diagnostics.push(value) });
  assert.equal(disabled(request(), () => assert.fail('missing credentials must not schedule')), false);
  assert.deepEqual(diagnostics, [{ code: 'missing_credentials' }]);

  const failing = createWebCrawlerCollector({
    projectId: 'project-1', crawlerKey: key,
    fetchImpl: async () => ({ status: 503 }),
    onDiagnostic: (value) => diagnostics.push(value),
  });
  let task;
  assert.equal(failing(request(), (scheduled) => { task = scheduled; }), true);
  await task;
  assert.deepEqual(diagnostics.at(-1), { code: 'collector_http_error', statusCode: 503 });
});

test('default timeout allows a slow backend wake-up and explicit timeout is diagnosed', async () => {
  const diagnostics = [];
  const slow = createWebCrawlerCollector({
    projectId: 'project-1', crawlerKey: key,
    fetchImpl: async () => new Promise((resolve) => setTimeout(() => resolve({ status: 202 }), 850)),
    onDiagnostic: (value) => diagnostics.push(value),
  });
  let slowTask;
  assert.equal(slow(request(), (task) => { slowTask = task; }), true);
  await slowTask;
  assert.deepEqual(diagnostics, []);

  const timedOut = createWebCrawlerCollector({
    projectId: 'project-1', crawlerKey: key, timeoutMs: 100,
    fetchImpl: async (_url, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }),
    onDiagnostic: (value) => diagnostics.push(value),
  });
  let timeoutTask;
  assert.equal(timedOut(request(), (task) => { timeoutTask = task; }), true);
  await timeoutTask;
  assert.deepEqual(diagnostics.at(-1), { code: 'collector_timeout' });
});

test('web collector ignores ordinary users, API routes, and invalid scheduling callbacks', () => {
  const collect = createWebCrawlerCollector({ projectId: 'project-1', crawlerKey: key });
  const schedule = () => assert.fail('ignored requests must not schedule');
  assert.equal(collect(request({ headers: { get: () => 'Mozilla/5.0 Chrome/154 Safari/537.36' } }), schedule), false);
  assert.equal(collect(request({ url: 'https://www.example.com/api/contact' }), schedule), false);
  assert.equal(collect(request(), undefined), false);
});
