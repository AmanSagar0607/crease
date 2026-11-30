import { createWebCrawlerCollector } from './web-crawler.js';

/** Create a Next.js adapter over the hosting-neutral Web Request collector. */
export function createNextCrawlerProxy(options = {}) {
  const collect = createWebCrawlerCollector(options);
  return function collectNextCrawlerRequest(request, event) {
    if (!event || typeof event.waitUntil !== 'function') return false;
    return collect(request, (task) => event.waitUntil(task));
  };
}
