import { classifyCrawler } from './crawler.js';

const DEFAULT_ENDPOINT = 'https://www.zappa.in/api/ai-crawlers';
const PRIVATE_KEY = /^ZappaCrawler_[A-Za-z0-9_-]{32,}$/;
const HOST_LABELS = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const NON_PAGE_PATH = /(?:^\/_next\/|^\/api\/|\.(?:avif|bmp|css|gif|ico|jpe?g|js|map|mjs|png|svg|webp|woff2?|ttf|eot|pdf|zip|xml)$)/i;

/**
 * Create an Edge-safe collector for Next.js Proxy (or Middleware on older Next.js).
 * Call it with the incoming Request and NextFetchEvent; it only schedules work for
 * recognized crawler-like GET/HEAD requests and never changes the page response.
 */
export function createNextCrawlerProxy({
  projectId,
  crawlerKey,
  endpoint = DEFAULT_ENDPOINT,
  fetchImpl = globalThis.fetch,
  timeoutMs = 800,
} = {}) {
  // Keep collection optional in local/preview environments where secrets are absent.
  if (!projectId || !crawlerKey) return () => false;
  if (typeof projectId !== 'string' || !projectId.trim()) throw new TypeError('projectId is required');
  if (typeof crawlerKey !== 'string' || !PRIVATE_KEY.test(crawlerKey)) throw new TypeError('A private Zappa crawler key is required');
  if (typeof fetchImpl !== 'function') throw new TypeError('Fetch is required');

  const target = new URL(endpoint);
  if (target.protocol !== 'https:' && target.hostname !== 'localhost') throw new TypeError('The crawler endpoint must use HTTPS');
  const safeTimeout = Math.max(100, Math.min(Number(timeoutMs) || 800, 3000));

  return function collectNextCrawlerRequest(request, event) {
    const userAgent = request?.headers?.get?.('user-agent')?.slice(0, 1024) ?? '';
    if (!classifyCrawler(userAgent)) return false;

    const method = String(request.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') return false;

    let url;
    try {
      url = new URL(request.url);
    } catch {
      return false;
    }
    const path = url.pathname;
    if (!HOST_LABELS.test(url.hostname) || !path.startsWith('/') || path.length > 512 || NON_PAGE_PATH.test(path)) return false;
    if (!event || typeof event.waitUntil !== 'function' || typeof globalThis.crypto?.randomUUID !== 'function') return false;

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
        // Proxy runs before the route, so the final HTTP status is not observable here.
        // 0 is the API's documented sentinel for a status unavailable in Proxy.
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
      .catch(() => {})
      .finally(() => clearTimeout(timeout));

    try {
      event.waitUntil(task);
      return true;
    } catch {
      // Telemetry must never break or delay the site's page response.
      return false;
    }
  };
}
