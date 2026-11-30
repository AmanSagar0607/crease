# @aman-sagar06077/zappa-analytics

Add Zappa page views and custom events to a site.

## Next.js

```bash
npm i @aman-sagar06077/zappa-analytics
```

```tsx
import { Analytics } from '@aman-sagar06077/zappa-analytics/next';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html><body>{children}<Analytics
    projectId={process.env.NEXT_PUBLIC_ZAPPA_PROJECT_ID!}
    writeKey={process.env.NEXT_PUBLIC_ZAPPA_WRITE_KEY!}
    endpoint={process.env.NEXT_PUBLIC_ZAPPA_ENDPOINT}
  /></body></html>;
}
```

Copy `NEXT_PUBLIC_ZAPPA_PROJECT_ID`, `NEXT_PUBLIC_ZAPPA_WRITE_KEY`, and `NEXT_PUBLIC_ZAPPA_ENDPOINT` from Zappa's Installation setup into `.env.local` and your production hosting environment. `NEXT_PUBLIC_ZAPPA_ENDPOINT` must point to the collector that should receive events; for Cloudflare geolocation, use the geo-ingest Worker URL. `NEXT_PUBLIC_ZAPPA_ORIGIN` is for loading Zappa's hosted script in script-tag installs and does not select the NPM collector. Next.js embeds `NEXT_PUBLIC_*` values at build time, so redeploy after changing them. These values are public browser configuration; the write key scopes events to one project and is not a secret.

## Any JavaScript site

```js
import { init } from '@aman-sagar06077/zappa-analytics';
const analytics = init({ projectId: 'YOUR_PROJECT_ID', writeKey: 'Zappa_YOUR_PROJECT_WRITE_KEY' });
analytics.track('signup_completed', { plan: 1 });
```

The SDK defaults to Zappa's hosted collector at `https://www.zappa.in/api/events`. Override `endpoint` only when using a different collector.

Only initialize analytics when your consent policy permits it. Pass `enabled={false}` to the Next.js component until consent is granted, then render it with `enabled` set to `true`. `init` fails closed without a valid write key. The package tracks initial navigation, History API push/replace, query-only changes and browser back/forward, suppressing duplicate pageviews. It shares a persistent first-party visitor and session hint across tabs; the collector assigns the authoritative session after 30 minutes of inactivity or at a UTC day boundary. Use `analytics.reset()` to start a fresh anonymous identity and `analytics.optOut()` to stop collection and clear identifiers. Events are sent in batches of up to 20 and retried on transient network failures.

## AI crawler observations on Next.js/Vercel

Browser analytics cannot see crawlers that do not execute JavaScript. For Next.js, add the collector to the site's existing `proxy.ts` (Next.js 16+) or `middleware.ts` (older Next.js). Do not replace existing auth, redirects, or rewrites; call the collector and keep the site's existing response logic:

```ts
import { createNextCrawlerProxy } from '@aman-sagar06077/zappa-analytics/next-crawler';

const collectZappaCrawlerRequest = createNextCrawlerProxy({
  projectId: process.env.ZAPPA_PROJECT_ID ?? '',
  crawlerKey: process.env.ZAPPA_CRAWLER_KEY ?? '',
});

// Inside your existing proxy/middleware function, before returning its response:
collectZappaCrawlerRequest(request, event);
```

The Next.js `event` argument keeps the small telemetry request alive after the site response is returned. The collector only reports recognized crawler-like GET/HEAD page requests, removes query strings, sends no IP address, and records status as `0` (unknown) because Proxy runs before the route. It recognizes known search crawlers and user-triggered fetchers, including Perplexity-User and Claude-Agent. Unknown user agents that identify themselves with bot, crawler, spider, agent, assistant, or fetcher terms are also reported under generic unverified labels, so new providers do not require a package release just to appear. Extend your existing matcher to include public page routes while excluding static assets and API routes. In the Vercel project, set `ZAPPA_PROJECT_ID` and `ZAPPA_CRAWLER_KEY` as server-only environment variables, then redeploy. The key is private: never add a `NEXT_PUBLIC_` prefix or commit it.

## AI crawler observations on Node/Express

For Node/Express-style sites, use the optional server middleware from the separate `./crawler` export:

```js
import express from 'express';
import { createCrawlerMiddleware } from '@aman-sagar06077/zappa-analytics/crawler';

const app = express();
app.use(createCrawlerMiddleware({
  projectId: process.env.ZAPPA_PROJECT_ID,
  crawlerKey: process.env.ZAPPA_CRAWLER_KEY,
  // Optional when using a self-hosted collector:
  // endpoint: process.env.ZAPPA_CRAWLER_ENDPOINT,
}));
```

Generate or rotate the private crawler key in the Zappa dashboard under **Overview → AI Traffic → AI crawlers**. The middleware logs recognized crawler-like requests asynchronously after the response completes. It records the hostname, query-free path, method, status, timestamp, bounded User-Agent and a deduplication ID; it does not send request bodies or IP addresses. Requests are identified by User-Agent patterns only and are explicitly marked **unverified**—this does not prove that a request came from the crawler operator.
