export type WebCrawlerRequest = {
  url: string;
  method?: string;
  headers: { get(name: string): string | null };
};

export type CrawlerDiagnostic = {
  code: 'missing_credentials' | 'collector_http_error' | 'collector_timeout' | 'collector_transport_error' | 'schedule_failed';
  statusCode?: number;
};

export type WebCrawlerCollectorOptions = {
  projectId?: string;
  crawlerKey?: string;
  endpoint?: string;
  fetchImpl?: (input: URL, init: Record<string, unknown>) => Promise<unknown>;
  timeoutMs?: number;
  /** Optional safe diagnostic hook. Values never include secrets or request data. */
  onDiagnostic?: (diagnostic: CrawlerDiagnostic) => void;
};

/** Create a Web Request collector usable from any hosting/runtime request hook. */
export function createWebCrawlerCollector(
  options?: WebCrawlerCollectorOptions,
): (request: WebCrawlerRequest, schedule: (task: Promise<unknown>) => void) => boolean;
