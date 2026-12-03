import { classifyCrawler } from './crawler.js';

const DEFAULT_ENDPOINT = 'https://www.zappa.in/api/ai-crawlers';
const DEFAULT_TIMEOUT_MS = 90_000;
const MAX_TIMEOUT_MS = 120_000;
const PRIVATE_KEY = /^ZappaCrawler_[A-Za-z0-9_-]{32,}$/;
const HOST_LABELS = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const NON_PAGE_PATH = /(?:^\/_next\/|^\/api\/|\.(?:avif|bmp|css|gif|ico|jpe?g|js|map|mjs|png|svg|webp|woff2?|ttf|eot|pdf|zip|xml)$)/i;

/**
 * Build a framework-neutral collector for Web Request runtimes. The host calls
 * it from its request hook and passes a callback that keeps `task` alive after
 * the response, such as Cloudflare's ctx.waitUntil or Next's event.waitUntil.
 * Diagnostics contain codes/status only and never include credentials, bodies,
 * IP addresses, query strings, or full URLs.
 */
export function createWebCrawlerCollector({
  projectId,
  crawlerKey,
  endpoint = DEFAULT_ENDPOINT,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  onDiagnostic,
} = {}) {
  const diagnose = (code, statusCode) => {
    if (typeof onDiagnostic !== 'function') return;
    try { onDiagnostic(statusCode === undefined ? { code } : { code, statusCode }); } catch { /* Diagnostics must not affect requests. */ }
  };

  // Make missing production configuration observable without breaking the site.
  if (!projectId || !crawlerKey) {
    diagnose('missing_credentials');
    return () => false;
  }
  if (typeof projectId !== 'string' || !projectId.trim()) throw new TypeError('projectId is required');
  if (typeof crawlerKey !== 'string' || !PRIVATE_KEY.test(crawlerKey)) throw new TypeError('A private Zappa crawler key is required');
  if (typeof fetchImpl !== 'function') throw new TypeError('Fetch is required');

  const target = new URL(endpoint);
  if (target.protocol !== 'https:' && target.hostname !== 'localhost') throw new TypeError('The crawler endpoint must use HTTPS');
  const safeTimeout = Math.max(100, Math.min(Number(timeoutMs) || DEFAULT_TIMEOUT_MS, MAX_TIMEOUT_MS));

  return function collectWebCrawlerRequest(request, schedule) {
    const userAgent = request?.headers?.get?.('user-agent')?.slice(0, 1024) ?? '';
    if (!classifyCrawler(userAgent)) return false;

    const method = String(request.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') return false;

    let url;
    try { url = new URL(request.url); } catch { return false; }
    const path = url.pathname;
    if (!HOST_LABELS.test(url.hostname) || !path.startsWith('/') || path.length > 512 || NON_PAGE_PATH.test(path)) return false;
    if (typeof schedule !== 'function' || typeof globalThis.crypto?.randomUUID !== 'function') return false;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), safeTimeout);
    const payload = {
      projectId,
      requests: [{
        requestId: globalThis.crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        hostname: url.hostname.toLowerCase().replace(/\.$/, ''),
        path,
        method,
        statusCode: 0,
        userAgent,
      }],
    };

    const task = Promise.resolve()
      .then(() => fetchImpl(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Zappa-Crawler-Key': crawlerKey },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }))
      .then(async (response) => {
        if (typeof response?.status === 'number' && response.status >= 400) {
          diagnose('collector_http_error', response.status);
          return;
        }
        if (typeof response?.json !== 'function') return;
        try {
          const result = await response.json();
          if (result.accepted === 0) diagnose('collector_no_requests_accepted', response.status);
        } catch { diagnose('collector_invalid_response', response.status); }
      })
      .catch(() => diagnose(controller.signal.aborted ? 'collector_timeout' : 'collector_transport_error'))
      .finally(() => clearTimeout(timeout));

    try {
      schedule(task);
      return true;
    } catch {
      clearTimeout(timeout);
      diagnose('schedule_failed');
      return false;
    }
  };
}
