import { canonicalSeriesKey, resolveSeriesStyle, type StyleContext, seriesLabel, sourceIdentity } from './series-theme';
import type { AiTrafficReport } from '../reporting';
import { autoGranularity, DAY, HOUR, type WindowRange } from './chart-model';

export type Category = 'all' | 'answers' | 'indexing' | 'training' | 'search' | 'other';
export type ViewState = { tab: 'referrals' | 'crawlers'; category: Category; grouping: 'sources' | 'pages' | 'vendor'; selected: string[] | null; excluded: string[]; metric: 'requests' | 'pages' | 'crawlers' | 'visitors' | 'sessions'; granularity: 'auto' | 'hour' | 'day' | 'week'; compare: boolean; verification: 'all' | 'verified' | 'unverified'; pinned: string | null; windowMode: 'fit' | 'full'; from: string | null; to: string | null; chartType: 'auto' | 'lines' | 'bars' | 'area'; scale: 'linear' | 'sqrt' | 'share'; timezone: 'UTC' | 'local'; smallMultiples: boolean; fitSelection: boolean; expandOther: boolean };
export type CrawlerBucket = { date: string; crawler: string; organization: string; category: string; path: string; verification_status: string; requests: number; first_seen: string; last_seen: string };
export type ReferralSession = { session_id: string; visitor_id: string; platform: string; path: string; started_at: string };
export type Period = { crawler_buckets: CrawlerBucket[]; referral_sessions: ReferralSession[]; referral_visitors: {visitor_id:string;platform:string;path:string;occurred_at:string}[]; truncated: boolean };
export type Explorer = { current: Period; previous: Period; collector_latest_at: string | null; limit: number };
export type Ranking = { id: string; label: string; count: number; previous: number; first: string | null; last: string | null; verified: boolean; color: string; style: ReturnType<typeof resolveSeriesStyle>; sparkline: number[] };
export type PlotPoint = { date: string; total: number; previous: number; spike: boolean; [key: string]: string | number | boolean };
export const CATEGORY_LABELS: Record<Category, string> = { all: 'All', answers: 'AI answers', indexing: 'AI indexing', training: 'Training', search: 'Search bots', other: 'Other' };
export const DEFAULT_VIEW: ViewState = { tab: 'crawlers', category: 'all', grouping: 'sources', selected: null, excluded: [], metric: 'requests', granularity: 'auto', compare: false, verification: 'all', pinned: null, windowMode: 'fit', from: null, to: null, chartType: 'auto', scale: 'linear', timezone: 'UTC', smallMultiples: false, fitSelection: false, expandOther: false };
// Purpose categories are the backend's recorded User-Agent classification, not identity proof.
// Vendor references: https://developers.openai.com/api/docs/bots
// https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
// https://docs.perplexity.ai/docs/resources/perplexity-crawlers
const CATEGORY_MAP: Record<string, Category> = { ai_assistant_fetcher: 'answers', ai_search_crawler: 'indexing', ai_training_crawler: 'training', general_search_crawler: 'search' };
// Friendly display only; raw crawler IDs retain filtering and diagnostic meaning.
export function agentLabel(name: string) { return name.replace(/-User$/i, ''); }
export function categoryOf(category: string): Category { return CATEGORY_MAP[category] || 'other'; }
export function seriesColor(id: string) { return resolveSeriesStyle(canonicalSeriesKey(id)).accent; }
export function percentChange(now: number, before: number) { return before ? `${now >= before ? '+' : ''}${Math.round((now - before) / before * 100)}%` : now ? 'New in comparison' : 'No change'; }
export function spikeIndices(values: number[]) { const mean = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length); const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, values.length)); return values.map((value) => sd > 0 && value > mean + 2 * sd); }
export function parseView(params: URLSearchParams): ViewState {
  const get = <T extends string>(key: string, choices: readonly T[], fallback: T): T => choices.includes(params.get(`ai_${key}`) as T) ? params.get(`ai_${key}`) as T : fallback;
  let selected: string[] | null = null; let excluded: string[] = [];
  try { const value=JSON.parse(params.get('ai_exclude')||'[]');if(Array.isArray(value))excluded=value.filter((item): item is string=>typeof item==='string'); }catch{}
  if (params.has('ai_filters')) { try { const value = JSON.parse(params.get('ai_filters') || '[]'); if (Array.isArray(value)) selected = value.filter((item): item is string => typeof item === 'string'); } catch { selected = null; } }
  const from = params.get('from'), to = params.get('to');
  const validWindow = from && to && Number.isFinite(Date.parse(from)) && Date.parse(to) > Date.parse(from);
  return { tab: get('tab', ['referrals', 'crawlers'], DEFAULT_VIEW.tab), category: get('category', ['all', 'answers', 'indexing', 'training', 'search', 'other'], 'all'), grouping: get('group', ['sources', 'pages', 'vendor'], 'sources'), selected, excluded, metric: get('metric', ['requests', 'pages', 'crawlers', 'visitors', 'sessions'], 'requests'), granularity: get('bucket', ['auto', 'hour', 'day', 'week'], 'auto'), compare: params.get('ai_compare') === '1', verification: get('verification', ['all', 'verified', 'unverified'], 'all'), pinned: params.get('ai_pin'), windowMode: params.get('view') === 'full' ? 'full' : 'fit', from: validWindow ? from : null, to: validWindow ? to : null, chartType: get('chart', ['auto','lines','bars','area'], 'auto'), scale: get('scale', ['linear','sqrt','share'], 'linear'), timezone: get('timezone', ['UTC','local'], 'UTC'), smallMultiples: params.get('ai_multiples') === '1', fitSelection: params.get('ai_fit_selection') === '1', expandOther: params.get('ai_expand_other') === '1' };
}
export function writeView(params: URLSearchParams, state: ViewState) {
  const next = new URLSearchParams(params);
  const canonical=(id:string)=>canonicalSeriesKey(id,state.grouping==='sources'?'bot':state.grouping);
  state={...state,selected:state.selected?.map(canonical)??null,excluded:state.excluded.map(canonical),pinned:state.pinned?canonical(state.pinned):null};
  const values: Record<string, string | null> = { tab: state.tab, category: state.category, group: state.grouping, filters: state.selected === null ? null : JSON.stringify(state.selected), exclude: state.excluded.length ? JSON.stringify(state.excluded) : null, metric: state.metric, bucket: state.granularity, compare: state.compare ? '1' : null, verification: state.verification === 'all' ? null : state.verification, pin: state.pinned };
  Object.assign(values, { chart: state.chartType, scale: state.scale, timezone: state.timezone, multiples: state.smallMultiples ? '1' : null, fit_selection: state.fitSelection ? '1' : null, expand_other: state.expandOther ? '1' : null });
  Object.entries(values).forEach(([key, value]) => value === null ? next.delete(`ai_${key}`) : next.set(`ai_${key}`, value));
  next.set('view', state.windowMode);
  for (const key of ['from', 'to'] as const) { if (state[key]) next.set(key, state[key]); else next.delete(key); }
  return next;
}
const asDate = (value: string) => Date.parse(value.length === 10 ? `${value}T00:00:00Z` : value);
type Item = { source: string; path: string; date: string; count: number; visitor?: string; session?: string; first: string; last: string; verified: boolean; crawler?: string; organization?: string };
function items(period: Period, state: ViewState, category = true): Item[] {
  if (state.tab === 'referrals') return state.metric === 'sessions' ? period.referral_sessions.map(row => ({ source: row.platform, path: row.path, date: row.started_at, count: 1, visitor: row.visitor_id, session: row.session_id, first: row.started_at, last: row.started_at, verified: false })) : period.referral_visitors.map(row => ({ source: row.platform, path: row.path, date: row.occurred_at, count: 1, visitor: row.visitor_id, first: row.occurred_at, last: row.occurred_at, verified: false }));
  return period.crawler_buckets.filter(row => (!category || state.category === 'all' || categoryOf(row.category) === state.category) && (state.verification === 'all' || row.verification_status === state.verification)).map(row => ({ source: row.crawler, crawler: row.crawler, organization: row.organization, path: row.path, date: row.date, count: row.requests, first: row.first_seen, last: row.last_seen, verified: row.verification_status === 'verified' }));
}
function measure(rows: Item[], metric: ViewState['metric']) {
  if (metric === 'pages') return new Set(rows.map(row => row.path)).size;
  if (metric === 'crawlers') return new Set(rows.map(row => row.source)).size;
  if (metric === 'visitors') return new Set(rows.map(row => row.visitor).filter(Boolean)).size;
  if (metric === 'sessions') return new Set(rows.map(row => row.session).filter(Boolean)).size;
  return rows.reduce((sum, row) => sum + row.count, 0);
}
export function sourcePages(explorer: Explorer, state: ViewState, id: string, range: WindowRange) {
  const grouping = state.grouping === 'vendor' ? 'vendor' : 'bot';
  const metric = state.tab === 'crawlers' ? 'requests' : state.metric === 'sessions' ? 'sessions' : 'visitors';
  const pages = new Map<string, Item[]>();
  for (const row of items(explorer.current, state)) {
    const timestamp = Date.parse(row.date);
    if (timestamp < range.from || timestamp >= range.to || canonicalSeriesKey(row.source, grouping, row.organization) !== id) continue;
    const bucket = pages.get(row.path);
    if (bucket) bucket.push(row);
    else pages.set(row.path, [row]);
  }
  return [...pages].map(([path, rows]) => ({ path, count: measure(rows, metric) }))
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path));
}

export function shapeTraffic(explorer: Explorer, state: ViewState, start: string, end: string, styleContext: StyleContext = {}, visible?: WindowRange, pixels = 720) {
  const metric = state.tab === 'referrals' ? (state.metric === 'sessions' ? 'sessions' : 'visitors') : (['requests', 'pages', 'crawlers'].includes(state.metric) ? state.metric : 'requests');
  const lo = asDate(start), hi = asDate(end) + 86_400_000, span = hi - lo;
  const granularity = state.granularity === 'auto' ? autoGranularity(visible ? visible.to - visible.from : span, pixels) : state.granularity;
  const local = state.timezone === 'local';
  const boundary = (timestamp: number) => {
    const date = new Date(timestamp);
    if (granularity === 'hour') return Math.floor(timestamp / HOUR) * HOUR;
    if (local) { date.setHours(0, 0, 0, 0); if (granularity === 'month') date.setDate(1); if (granularity === 'week') date.setDate(date.getDate() - (date.getDay() + 6) % 7); }
    else { date.setUTCHours(0, 0, 0, 0); if (granularity === 'month') date.setUTCDate(1); if (granularity === 'week') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7); }
    return date.getTime();
  };
  const starts: number[] = [];
  for (let timestamp = boundary(lo); timestamp < hi;) {
    starts.push(timestamp);
    if (granularity === 'hour') timestamp += HOUR;
    else { const date = new Date(timestamp); if (granularity === 'month') { if (local) date.setMonth(date.getMonth() + 1); else date.setUTCMonth(date.getUTCMonth() + 1); } else if (local) date.setDate(date.getDate() + (granularity === 'week' ? 7 : 1)); else date.setUTCDate(date.getUTCDate() + (granularity === 'week' ? 7 : 1)); timestamp = date.getTime(); }
  }
  const bucketIndices = new Map(starts.map((timestamp, index) => [timestamp, index]));
  const groupBy = state.grouping === 'sources' ? 'bot' : state.grouping;
  const style = (id: string, organization?:string) => resolveSeriesStyle(id, {...styleContext, groupBy, vendorId: sourceIdentity(id,organization).vendorId||undefined});
  const color = (id: string, organization?:string) => style(id,organization).accent;
  const sourceId = (row: Item) => canonicalSeriesKey(state.grouping === 'pages' ? row.path : row.source, groupBy, row.organization);
  const canonical = (id: string) => canonicalSeriesKey(id, groupBy);
  const allCurrent = items(explorer.current, state), allPrevious = items(explorer.previous, state);
  const selected=state.selected===null?null:new Set(state.selected.map(canonical)), excluded=new Set(state.excluded.map(canonical));
  const chosen = (row: Item) => selected===null?!excluded.has(sourceId(row)):selected.has(sourceId(row));
  const current = allCurrent.filter(chosen), previous = allPrevious.filter(chosen);
  const bucket = (row: Item, offset = 0) => bucketIndices.get(boundary(asDate(row.date) + offset)) ?? -1;
  const length = starts.length;
  const group = (rows: Item[]) => { const map = new Map<string, Item[]>(); for (const row of rows) { const id = sourceId(row); const list = map.get(id) || []; list.push(row); map.set(id, list); } return map; };
  const currentGroups = group(current), previousGroups = group(previous);
  const rankings: Ranking[] = [...currentGroups.entries()].map(([id, rows]) => ({ id, label: state.grouping === 'sources' ? agentLabel(rows[0].source) : state.grouping==='vendor'?seriesLabel(id,agentLabel(rows[0].source)):id, count: measure(rows, metric), previous: measure(previousGroups.get(id) || [], metric), first: rows.reduce<string | null>((a, r) => !a || r.first < a ? r.first : a, null), last: rows.reduce<string | null>((a, r) => !a || r.last > a ? r.last : a, null), verified: rows.every(row => row.verified), color: color(id,rows[0].organization), style: style(id,rows[0].organization), sparkline: Array.from({ length: Math.min(7, length) }, (_, i) => measure(rows.filter(row => bucket(row) === Math.max(0, length - 7) + i), metric)) })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  const top = state.expandOther ? rankings : rankings.slice(0, 5);
  if (state.pinned && !top.some(row => row.id === state.pinned)) { const pinned = rankings.find(row => row.id === state.pinned); if (pinned) top.push(pinned); }
  const overflow = rankings.length > top.length;
  const series = top.map((row, index) => ({ id: row.id, name: row.label, key: `s${index}`, color: row.color, vendorId: row.style.vendorId }));
  if (overflow) series.push({ id: '__other', name: `Other (${rankings.length - top.length})`, key: `s${top.length}`, color: color('__other'), vendorId: null });
  const currentBuckets = new Map<number,Item[]>(), previousBuckets = new Map<number,Item[]>();
  for (const [rows,target,offset] of [[current,currentBuckets,0],[previous,previousBuckets,span]] as const) for(const row of rows){const index=bucket(row,offset);if(index<0||index>=length)continue;const list=target.get(index)||[];list.push(row);target.set(index,list);}
  const dates = starts.map((timestamp, index) => ({ date: new Date(timestamp).toISOString(), total: measure(currentBuckets.get(index)||[], metric), previous: measure(previousBuckets.get(index)||[], metric), spike: false } as PlotPoint));
  const topIds = new Set(top.map(row=>row.id));
  dates.forEach((point,index)=>{const rows=currentBuckets.get(index)||[];const groups=group(rows);series.forEach(seriesRow=>{point[seriesRow.key]=measure(seriesRow.id==='__other'?rows.filter(row=>!topIds.has(sourceId(row))):groups.get(seriesRow.id)||[],metric);});});
  const sourceBuckets = [...currentGroups.entries()].map(([id, rows]) => ({ id, dates: [...new Set(rows.map(row => bucket(row)))].filter(index => index >= 0).map(index => starts[index]) }));
  const spikes = spikeIndices(dates.map(row => row.total)); dates.forEach((point, i) => { point.spike = spikes[i]; });
  const options = [...group(allCurrent).entries()].map(([id, rows]) => ({ id, label: state.grouping === 'sources' ? agentLabel(rows[0].source) : state.grouping==='vendor'?seriesLabel(id,agentLabel(rows[0].source)):id, count: measure(rows, metric), color: color(id,rows[0].organization) })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  const categories = Object.fromEntries((Object.keys(CATEGORY_LABELS) as Category[]).map(category => [category, explorer.current.crawler_buckets.filter(row => (category === 'all' || categoryOf(row.category) === category) && (state.verification === 'all' || row.verification_status === state.verification)).filter(row => state.selected === null ? !excluded.has(canonicalSeriesKey(state.grouping === 'pages' ? row.path : row.crawler,groupBy,row.organization)) : selected!.has(canonicalSeriesKey(state.grouping === 'pages' ? row.path : row.crawler,groupBy,row.organization))).reduce((sum, row) => sum + row.requests, 0)])) as Record<Category, number>;
  return { rankings, points: dates, series, sourceBuckets, options, total: measure(current, metric), previous: measure(previous, metric), categories, metric, granularity, hasOther: explorer.current.crawler_buckets.some(row => categoryOf(row.category) === 'other'), truncated: explorer.current.truncated || explorer.previous.truncated };
}
export function getExplorer(report: AiTrafficReport | null | undefined): Explorer | null { return (report as (AiTrafficReport & { explorer?: Explorer }) | null)?.explorer ?? null; }
