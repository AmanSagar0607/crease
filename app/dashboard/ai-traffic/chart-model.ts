import type { PlotPoint } from './data';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export type WindowRange = { from: number; to: number };
export type Granularity = 'hour' | 'day' | 'week' | 'month';

export function clampWindow(window: WindowRange, full: WindowRange, minimum = 6 * HOUR): WindowRange {
  const size = Math.min(full.to - full.from, Math.max(minimum, window.to - window.from));
  const from = Math.max(full.from, Math.min(full.to - size, window.from));
  return { from, to: from + size };
}

export function fitWindow(points: { date: string; total: number }[], full: WindowRange, bucket = DAY): WindowRange {
  const active = points.filter(point => point.total > 0);
  if (!active.length) return full;
  const first = Date.parse(active[0].date), last = Date.parse(active[active.length - 1].date);
  if ((last - first + bucket) / (full.to - full.from) > .6) return full;
  return { from: Math.max(full.from, Math.min(first - bucket, full.to - 7 * bucket)), to: full.to };
}

export function zoomWindow(window: WindowRange, full: WindowRange, factor: number, anchor = (window.from + window.to) / 2, minimum = 6 * HOUR) {
  const ratio = Math.max(0, Math.min(1, (anchor - window.from) / (window.to - window.from)));
  const size = Math.min(full.to - full.from, Math.max(minimum, (window.to - window.from) * factor));
  return clampWindow({ from: anchor - size * ratio, to: anchor + size * (1 - ratio) }, full, minimum);
}

export function panWindow(window: WindowRange, full: WindowRange, delta: number) {
  return clampWindow({ from: window.from + delta, to: window.to + delta }, full);
}

export function overviewWindow(start: WindowRange, full: WindowRange, kind: 'left' | 'right' | 'pan' | 'select', origin: number, position: number, minimum = 6 * HOUR) {
  const min = Math.min(minimum, full.to - full.from);
  const snap = (value: number) => Math.max(full.from, Math.min(full.to, full.from + Math.round((value - full.from) / HOUR) * HOUR));
  const delta = snap(position) - snap(origin);
  if (kind === 'left') return { from: Math.max(full.from, Math.min(start.to - min, snap(start.from + delta))), to: start.to };
  if (kind === 'right') return { from: start.from, to: Math.min(full.to, Math.max(start.from + min, snap(start.to + delta))) };
  if (kind === 'pan') return clampWindow({ from: start.from + delta, to: start.to + delta }, full, min);
  return clampWindow({ from: snap(Math.min(origin, position)), to: snap(Math.max(origin, position)) }, full, min);
}

export function autoGranularity(span: number, pixels = 720): Granularity {
  if (span <= 2 * DAY) return 'hour';
  if (span <= 14 * DAY) return 'day';
  if (span <= 120 * DAY) return span / DAY <= pixels / 12 ? 'day' : 'week';
  return span <= 365 * DAY ? 'week' : 'month';
}

export function niceDomain(max: number) {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] };
  const raw = max * 1.1 / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, ([1, 2, 5, 10].find(value => value * magnitude >= raw) || 10) * magnitude);
  const top = Math.ceil(max * 1.1 / step) * step;
  return { max: top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step) };
}

export function trimSeries(points: PlotPoint[], key: string) {
  const first = points.findIndex(point => Number(point[key]) > 0);
  let last = points.length - 1;
  while (last >= 0 && !(Number(points[last][key]) > 0)) last--;
  return points.map((point, index) => first >= 0 && index >= first - 1 && index <= last + 1 ? point[key] : null);
}

export function scaleValue(value: number, total: number, scale: 'linear' | 'sqrt' | 'share') {
  return scale === 'sqrt' ? Math.sqrt(value) : scale === 'share' ? total ? value / total * 100 : 0 : value;
}

// Keep each series' extrema and endpoints. Tooltips still look up the original buckets.
export function downsample(points: PlotPoint[], pixels: number, keys: string[] = ['total']) {
  if (points.length <= pixels * 2) return points;
  const width = Math.max(1, Math.ceil(points.length / Math.max(1, pixels / Math.max(1, keys.length))));
  const indices = new Set([0, points.length - 1]);
  for (let start = 0; start < points.length; start += width) {
    const end = Math.min(points.length, start + width);
    for (const key of keys) {
      let min = start, max = start;
      for (let index = start + 1; index < end; index++) {
        if (Number(points[index][key]) < Number(points[min][key])) min = index;
        if (Number(points[index][key]) > Number(points[max][key])) max = index;
      }
      indices.add(min); indices.add(max);
    }
  }
  return [...indices].sort((a, b) => a - b).map(index => points[index]);
}

export function summarySentence(points: PlotPoint[], sources: number, metric: string, granularity: string, timezone = 'UTC') {
  const total = points.reduce((sum, point) => sum + point.total, 0);
  const busiest = points.reduce<PlotPoint | null>((best, point) => !best || point.total > best.total ? point : best, null);
  const label = busiest ? new Date(busiest.date).toLocaleString('en-US', { month: 'short', day: 'numeric', ...(granularity === 'hour' ? { hour: 'numeric' as const } : {}), timeZone: timezone }) : '';
  return `${total.toLocaleString()} ${metric === 'requests' ? 'crawler requests' : metric} · ${sources} ${sources === 1 ? 'source' : 'sources'}${busiest?.total ? ` · busiest ${granularity} ${label} (${busiest.total.toLocaleString()} ${metric})` : ''}`;
}
