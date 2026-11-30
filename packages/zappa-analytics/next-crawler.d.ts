export type NextCrawlerRequest = {
  url: string;
  method?: string;
  headers: { get(name: string): string | null };
};

export type NextCrawlerEvent = {
  waitUntil(promise: Promise<unknown>): void;
};

export type NextCrawlerOptions = {
  projectId: string;
  crawlerKey: string;
  endpoint?: string;
  fetchImpl?: (input: URL, init: Record<string, unknown>) => Promise<unknown>;
  timeoutMs?: number;
};

/** Create an Edge-safe collector for Next.js Proxy or Middleware request events. */
export function createNextCrawlerProxy(
  options: NextCrawlerOptions,
): (request: NextCrawlerRequest, event: NextCrawlerEvent) => boolean;
