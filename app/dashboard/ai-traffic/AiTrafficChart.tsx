'use client';
import { useEffect, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { PlotPoint } from './data';
import s from './ai-traffic.module.css';
import AiProviderIcon from './AiProviderIcon';

export type ChartSeries = { id: string; key: string; name: string; color: string };
export function bucketLabel(value: string, hourly = false) { return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', ...(hourly ? { hour: 'numeric' as const } : {}), timeZone: 'UTC' }); }
function relativeDate(value: string) { const today=new Date().toISOString().slice(0,10);const date=value.slice(0,10);const days = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000); return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : days > 0 ? `${days} days ago` : bucketLabel(value); }

export function ChartTooltip({ active, payload, series, hourly=false }: { active?: boolean; payload?: ReadonlyArray<{ payload?: PlotPoint }>; series: ChartSeries[]; hourly?:boolean }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return <div className={s.chartTooltip}><div><strong>{bucketLabel(point.date,hourly)}</strong>{point.spike && <span>Spike</span>}</div>{series.map(row => ({ ...row, value: Number(point[row.key] || 0) })).filter(row => row.value > 0).sort((a,b) => b.value-a.value).map(row => <p key={row.id}><i data-color-part="tooltip chip" data-color-key={row.id} style={{ background: row.color }} />{row.id!=='__other'&&!row.name.startsWith('/')&&<AiProviderIcon name={row.id} size={16}/>}<span>{row.name}</span><b>{row.value.toLocaleString()}</b></p>)}<p className={s.tooltipTotal}><span>Total</span><b>{point.total.toLocaleString()}</b></p><small>{relativeDate(point.date)} · UTC</small></div>;
}

export default function AiTrafficChart({ points, series, compare, highlighted, onHighlight, metric, granularity, chartRef }: { points: PlotPoint[]; series: ChartSeries[]; compare: boolean; highlighted: string | null; onHighlight: (id: string | null) => void; metric: string; granularity: string; chartRef: React.RefObject<HTMLDivElement | null> }) {
  const [keyboard, setKeyboard] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const lastDataset = useRef('');
  const key = points.map(point => `${point.date}:${point.total}`).join('|') + series.map(row => row.id).join('|');
  const animate = lastDataset.current !== key && !reduced;
  useEffect(() => { const media = window.matchMedia('(prefers-reduced-motion: reduce)'); const read=()=>setReduced(media.matches); read();media.addEventListener('change',read);return()=>media.removeEventListener('change',read); }, []);
  useEffect(() => { lastDataset.current = key; setKeyboard(null); }, [key]);
  const active = keyboard === null ? null : points[keyboard];
  const hasTraffic = points.some(point => point.total > 0);
  return <div className={s.chartColumn}>
    <div className={s.chartCaption}><span>{metric === 'requests' ? 'Crawler requests' : metric === 'pages' ? 'Unique pages' : metric === 'crawlers' ? 'Unique crawlers' : metric === 'sessions' ? 'Referral sessions' : 'Referral visitors'}</span><span>{granularity === 'hour' ? 'Hourly' : granularity === 'week' ? 'Weekly' : 'Daily'} · UTC</span></div>
    <div className={s.chart} ref={chartRef} role="img" tabIndex={0} aria-label={`${metric} over time. ${points.length} buckets. Use left and right arrows to inspect values, Escape to leave.`} onKeyDown={event => { if (event.key === 'Escape') { setKeyboard(null); return; } if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return; event.preventDefault(); const next = Math.max(0, Math.min(points.length-1, (keyboard ?? (event.key === 'ArrowRight' ? -1 : points.length)) + (event.key === 'ArrowRight' ? 1 : -1))); setKeyboard(next); const point=points[next]; if(point)setAnnouncement(`${bucketLabel(point.date, granularity==='hour')}, total ${point.total}. ${series.filter(row=>Number(point[row.key])>0).map(row=>`${row.name} ${point[row.key]}`).join(', ')}`); }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={points} margin={{ top: 15, right: 14, left: -14, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--ai-line)" strokeDasharray="3 5" />
          <XAxis dataKey="date" tickFormatter={value=>bucketLabel(String(value), granularity==='hour')} minTickGap={35} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--ai-muted)' }} tickMargin={12} />
          <YAxis allowDecimals={false} domain={[0,'auto']} tickCount={5} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--ai-muted)' }} />
          <Tooltip cursor={{ stroke: 'var(--ai-muted)', strokeWidth: 1, strokeDasharray: '3 3' }} content={<ChartTooltip series={series} hourly={granularity==='hour'} />} wrapperStyle={{ zIndex: 10, outline: 'none' }} />
          {active&&<ReferenceLine x={active.date} stroke="var(--ai-muted)" strokeDasharray="3 3"/>}
          {active&&<ReferenceDot x={active.date} y={active.total} r={5} fill="var(--ai-ink)" stroke="var(--ai-paper)" strokeWidth={2}/>}
          {compare && <Line dataKey="previous" name="Previous period" stroke="var(--ai-muted)" strokeWidth={1.5} strokeDasharray="5 5" dot={false} isAnimationActive={false} />}
          {series.map(row=><Line key={row.id} dataKey={row.key} name={row.name} type="monotoneX" className={`ai-series-${row.key}`} stroke={row.color} strokeWidth={highlighted===row.id?2.5:1.6} strokeOpacity={highlighted && highlighted!==row.id?.toString() ? .2 : .9} dot={points.length<3?{r:3}:false} activeDot={{ className:`ai-hover-${row.key}`, fill:row.color, stroke:row.color, r:4, onMouseOver:()=>onHighlight(row.id) }} onMouseEnter={()=>onHighlight(row.id)} onMouseLeave={()=>onHighlight(null)} isAnimationActive={animate} animationDuration={600} />)}
          <Line type="monotoneX" dataKey="total" name="Total" stroke="var(--ai-ink)" strokeWidth={2.2} dot={props=>{ const p=props.payload as PlotPoint; return p.spike ? <circle key={p.date} cx={props.cx} cy={props.cy} r={3.5} fill="var(--ai-ink)" stroke="var(--ai-paper)" strokeWidth={2}/> : <g key={p.date}/>; }} activeDot={{ r:5, stroke: 'var(--ai-paper)', strokeWidth:2 }} isAnimationActive={animate} animationDuration={600} />
        </LineChart>
      </ResponsiveContainer>
      {!hasTraffic && <div className={s.emptyChart}><strong>No {metric==='requests'?'crawler requests':'activity'} in this range.</strong><span>Try another category or clear your filters.</span></div>}
      {active && <div className={s.keyboardTooltip}><ChartTooltip active payload={[{payload:active}]} series={series} hourly={granularity==='hour'}/></div>}
    </div>
    <p className={s.lowData}>{points.filter(point=>point.total>0).length<3 && hasTraffic ? 'Not enough data to show a trend yet.' : 'Hover to explore · Arrow keys to inspect · Click a row to pin'}</p>
    <span className={s.srOnly} role="status" aria-live="polite">{announcement}</span>
    <div className={s.srOnly}><table><caption>AI traffic chart data, {granularity} buckets in UTC</caption><thead><tr><th>Date</th><th>Total</th>{series.map(row=><th key={row.id}>{row.name}</th>)}</tr></thead><tbody>{points.map(point=><tr key={point.date}><th>{point.date}</th><td>{point.total}</td>{series.map(row=><td key={row.id}>{Number(point[row.key])||0}</td>)}</tr>)}</tbody></table></div>
  </div>;
}
