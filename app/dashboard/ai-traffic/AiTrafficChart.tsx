'use client';
import { useEffect, useState } from 'react';
import type { PlotPoint } from './data';
import s from './ai-traffic.module.css';
import AiProviderIcon from './AiProviderIcon';

export type ChartSeries = { id: string; key: string; name: string; color: string };
export function bucketLabel(value: string, hourly = false, timezone = 'UTC') {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', ...(hourly ? { hour: 'numeric' as const, minute: '2-digit' as const } : {}), timeZone: timezone });
}
export function ChartTooltip({ active, payload, series, hourly = false, timezone = 'UTC', bucketEnd, onSeeAll, inlineExpand = false }: {
  active?: boolean; payload?: ReadonlyArray<{ payload?: PlotPoint }>; series: ChartSeries[]; hourly?: boolean; timezone?: string; bucketEnd?: string; onSeeAll?: () => void; inlineExpand?: boolean;
}) {
  const point = payload?.[0]?.payload;
  const [expanded, setExpanded] = useState(false);
  useEffect(() => setExpanded(false), [point?.date]);
  if (!active || !point) return null;
  const rows = series.map(row => ({ ...row, value: Number(point[`raw_${row.key}`] ?? point[row.key] ?? 0) })).filter(row => row.value > 0).sort((a, b) => b.value - a.value);
  const days = Math.max(0, Math.floor((Date.now() - Date.parse(point.date)) / 86_400_000));
  return <div className={s.chartTooltip}>
    <div><strong>{bucketLabel(point.date, hourly, timezone)}{bucketEnd ? ` – ${bucketLabel(bucketEnd, hourly, timezone)}` : ''}</strong>{point.spike && <span>Spike</span>}</div>
    <section className={s.tooltipRows} data-expanded={expanded || undefined} tabIndex={expanded ? 0 : undefined} aria-label="Agent request counts">
    {(expanded ? rows : rows.slice(0, 5)).map(row => <p key={row.id}><i data-color-part="tooltip chip" data-color-key={row.id} style={{ background: row.color }} />{row.id !== '__other' && !row.name.startsWith('/') && <AiProviderIcon name={row.id} size={16} />}<span>{row.name}</span><b>{row.value.toLocaleString()}</b></p>)}
    </section>
    {rows.length > 5 && <button className={s.tooltipExpandButton} type="button" aria-expanded={expanded} onClick={inlineExpand ? () => setExpanded(value => !value) : onSeeAll}>{expanded ? "Show less" : `Show more (+${rows.length - 5})`}</button>}
    <p className={s.tooltipTotal}><span>Total</span><b>{Number(point.raw_total ?? point.total).toLocaleString()}</b></p>
    <small>{days === 0 ? 'Within the last day' : `${days} ${days === 1 ? 'day' : 'days'} ago`} · {timezone}</small>
  </div>;
}
