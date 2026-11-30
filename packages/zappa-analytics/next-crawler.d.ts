export type NextCrawlerRequest = {
  url: string;
  method?: string;
  headers: { get(name: string): string | null };
};

export type NextCrawlerEvent = {
  waitUntil(promise: Promise<unknown>): void;
};

export type NextCrawlerOptions = import('./web-crawler.js').WebCrawlerCollectorOptions;

/** Create an Edge-safe collector for Next.js Proxy or Middleware request events. */
export function createNextCrawlerProxy(
  options: NextCrawlerOptions,
): (request: NextCrawlerRequest, event: NextCrawlerEvent) => boolean;
