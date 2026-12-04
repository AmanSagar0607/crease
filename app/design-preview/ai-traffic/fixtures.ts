import type { AiTrafficReport } from '../../dashboard/reporting';
import type { CrawlerBucket, Explorer } from '../../dashboard/ai-traffic/data';

export type Fixture = 'sparse' | 'dense' | 'single' | 'stress';
const sources = [
  ['ChatGPT-User', 'OpenAI', 'ai_assistant_fetcher'], ['Claude-User', 'Anthropic', 'ai_assistant_fetcher'],
  ['Perplexity-User', 'Perplexity', 'ai_assistant_fetcher'], ['GPTBot', 'OpenAI', 'ai_training_crawler'],
  ['Bingbot', 'Microsoft', 'general_search_crawler'], ['Meta-WebIndexer', 'Meta', 'ai_search_crawler'],
  ['Googlebot', 'Google', 'general_search_crawler'], ['ClaudeBot', 'Anthropic', 'ai_training_crawler'],
  ['PerplexityBot', 'Perplexity', 'ai_search_crawler'], ['Amazonbot', 'Amazon', 'ai_training_crawler'],
  ['Applebot', 'Apple', 'general_search_crawler'],
];
export function chartFixture(kind: Fixture) {
  const end = '2026-12-04', days = kind === 'dense' ? 90 : kind === 'stress' ? 4167 : 28;
  const last = Date.parse(`${end}T00:00:00Z`), first = last - (days - 1) * 86_400_000;
  const start = new Date(first).toISOString().slice(0, 10);
  const crawler_buckets: CrawlerBucket[] = [];
  const add = (source: number, timestamp: number, requests: number) => {
    const [crawler, organization, category] = sources[source], date = new Date(timestamp).toISOString();
    crawler_buckets.push({ date, crawler, organization, category, path: '/', verification_status: 'unverified', requests, first_seen: date, last_seen: date });
  };
  if (kind === 'sparse') {
    const observed = [['Meta-WebIndexer','Meta','ai_search_crawler'],['ChatGPT-User','OpenAI','ai_assistant_fetcher'],['Headless browser','','unknown_bot'],['Claude-User','Anthropic','ai_assistant_fetcher'],['SemrushBot','','general_search_crawler'],['Applebot','Apple','general_search_crawler'],['Bingbot','Microsoft','general_search_crawler'],['AprycoBot','','unknown_bot'],['KeenableBot','','unknown_bot'],['Unknown bot','','unknown_bot'],['webatlabot','','unknown_bot']];
    [[3,8,5,1,0,0,2,1,1,0,0],[6,0,0,3,3,2,0,0,0,1,1]].forEach((counts, day) => counts.forEach((requests, index) => { if (!requests) return; const [crawler,organization,category] = observed[index], date = new Date(last + (day - 1) * 86_400_000 + (index + 3) * 3_600_000).toISOString(); crawler_buckets.push({date,crawler,organization,category,path:'/',verification_status:'unverified',requests,first_seen:date,last_seen:date}); }));
  } else if (kind === 'stress') {
    for (let index = 0; index < 100000; index++) add(index % sources.length, first + index * 3_600_000, index % 997 === 0 ? 120 : index % 9 + 1);
  } else {
    for (let day = 0; day < days; day++) for (let source = 0; source < (kind === 'single' ? 1 : sources.length); source++) add(source, first + day * 86_400_000 + 12 * 3_600_000, Math.max(1, Math.round((Math.sin(day * .7 + source) * 3 + 4) * (source === 0 ? 3 : 1))));
  }
  const current: Explorer['current'] = { crawler_buckets, referral_sessions: [], referral_visitors: [], truncated: false };
  const total = crawler_buckets.reduce((sum, row) => sum + row.requests, 0);
  const report: AiTrafficReport = {
    model: 'first_touch', crawler_key_configured: true,
    referrals: { metrics: { visitors: 0, sessions: 0, pageviews: 0, conversions: null, conversion_rate: null }, platforms: [], landing_pages: [] },
    crawlers: { metrics: { requests: total, unique_crawlers: new Set(crawler_buckets.map(row => row.crawler)).size, pages: 1, latest_at: crawler_buckets.at(-1)?.last_seen ?? null }, platforms: [], top_pages: [], recent: [] },
    series: [], explorer: { current, previous: { crawler_buckets: [], referral_sessions: [], referral_visitors: [], truncated: false }, collector_latest_at: null, limit: kind === 'stress' ? 100000 : 20000, timezone: 'UTC' },
  };
  return { report, start, end };
}
