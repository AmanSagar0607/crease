'use client';

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Gauge } from '@/components/panelo-ui/blocks/stats/two/charts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MetricTrend from './MetricTrend';
import SectionHeading from './SectionHeading';
import { LayoutDashboard } from 'lucide-react';
import { display, type Report } from './reporting';
import s from './overview-stats.module.css';

const metrics = [
  { key: 'visitors', label: 'Unique visitors' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'pageviews', label: 'Page views' },
] as const;
type Metric = typeof metrics[number]['key'];

export default function OverviewStats({ report, pageviews = [] }: { report: Report; pageviews?: { date: string; pageviews: number }[] }) {
  const chartId = useId().replace(/:/g, '');
  const [metric, setMetric] = useState<Metric>('visitors');
  const [focusedVisitor, setFocusedVisitor] = useState<'new' | 'returning' | null>(null);
  const label = metrics.find(item => item.key === metric)!.label;
  const value = report.metrics[metric];
  const [inspection, setInspection] = useState<{ scope: string; index: number } | null>(null);
  const scope = metric + report.start + report.end;
  const reducedMotion = useReducedMotion();
  const series = metric === 'pageviews' ? pageviews.map(point => ({ date: point.date, value: point.pageviews })) : report.series.map(point => ({ date: point.date, value: point[metric] }));
  const max = Math.max(1, ...series.map(point => point.value));
  const points = series.length === 1
    ? [[0, 90 - series[0].value / max * 76], [600, 90 - series[0].value / max * 76]]
    : series.map((point, index) => [index / (series.length - 1) * 600, 90 - point.value / max * 76]);
  const path = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ');
  const hatch = chartId + '-trend';
  const inspected = inspection?.scope === scope ? Math.min(inspection.index, series.length - 1) : -1;
  const selected = inspected >= 0 ? series[inspected] : null;
  const tooltipPosition = series.length === 1 ? 50 : Math.max(0, inspected) / Math.max(1, series.length - 1) * 100;
  const dateLabel = (date: string) => new Date(date.slice(0, 10) + 'T00:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return <section className={s.card} aria-label="Overview statistics">
    <header className={s.header}><SectionHeading icon={<LayoutDashboard aria-hidden="true" />}>Overview</SectionHeading>
      <Select value={metric} onValueChange={value => { if (metrics.some(item => item.key === value)) setMetric(value as Metric); }}>
        <SelectTrigger aria-label="Overview metric"><SelectValue /></SelectTrigger>
        <SelectContent className={s.metricMenu}>{metrics.map(item => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}</SelectContent>
      </Select>
    </header>
    <div className={s.gauge} role="img" aria-label={metric === 'visitors' ? `${value} unique visitors: ${report.metrics.new_visitors} new, ${report.metrics.returning_visitors} returning` : `${value} ${label} in this period`}>
      <Gauge parts={metric === 'visitors' ? [
        { id: 'new', value: report.metrics.new_visitors, color: 'var(--foreground)' },
        { id: 'returning', value: report.metrics.returning_visitors, color: 'var(--muted-foreground)' },
      ] : [{ id: metric, value, color: 'var(--foreground)' }]}
        goal={Math.max(1, metric === 'visitors' ? report.metrics.new_visitors + report.metrics.returning_visitors : value)} active={metric === 'visitors' ? focusedVisitor : null} decorativeTail>
        <strong className={s.value}>{display(value)}</strong><span>{label}</span>
      </Gauge>
    </div>
    <div className={s.context}>
      {metric === 'visitors' ? <div className={s.breakdown}>{(['new', 'returning'] as const).map(kind => <button key={kind} type="button" data-active={focusedVisitor === kind || undefined} onPointerEnter={() => setFocusedVisitor(kind)} onPointerLeave={() => setFocusedVisitor(null)} onFocus={() => setFocusedVisitor(kind)} onBlur={() => setFocusedVisitor(null)}>{display(kind === 'new' ? report.metrics.new_visitors : report.metrics.returning_visitors)} {kind}</button>)}</div> : <p className={s.breakdown}>{metric === 'sessions' ? 'Sessions in this period' : 'Total page loads in this period'}</p>}
      <MetricTrend label={label} current={value} previous={report.previous[metric]} />
    </div>
    <div className={s.singleTrend} role="group" aria-label={`${label} daily trend, ${series.length} data points`}>
      <span className={s.trendLabel}>{label}</span>
      {series.length ? <div className={s.plot} tabIndex={0} role="group" aria-label={`${label} trend. Use left and right arrows to inspect daily values.`}
        onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)); setInspection({ scope, index: Math.round(ratio * (series.length - 1)) }); }}
        onPointerLeave={() => setInspection(null)} onFocus={() => setInspection({ scope, index: series.length - 1 })} onBlur={() => setInspection(null)}
        onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); setInspection({ scope, index: Math.max(0, Math.min(series.length - 1, (inspected < 0 ? series.length - 1 : inspected) + (event.key === 'ArrowLeft' ? -1 : 1))) }); } }}>
      <motion.svg key={scope} className={s.fullChart} viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"
        initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : .25 }}>
        <defs><pattern id={hatch} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="currentColor" strokeWidth=".6" opacity=".3" /></pattern></defs>
        <path d={`${path} L600 100 L0 100 Z`} fill={`url(#${hatch})`} />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        {selected && <><line x1={series.length === 1 ? 300 : inspected / (series.length - 1) * 600} x2={series.length === 1 ? 300 : inspected / (series.length - 1) * 600} y1="0" y2="100" stroke="var(--muted-foreground)" strokeDasharray="3 4" /><circle cx={series.length === 1 ? 300 : inspected / (series.length - 1) * 600} cy={90 - selected.value / max * 76} r="3" fill="var(--foreground)" stroke="var(--card)" /></>}
      </motion.svg>
      {selected && <div className={s.chartTooltip} style={{ left: `${tooltipPosition}%`, transform: `translateX(-${tooltipPosition}%)` }} role="status"><span>{dateLabel(selected.date)} · UTC</span><div>{label}<strong>{display(selected.value)}</strong></div></div>}
      </div> : <small className={s.noTrend}>No daily data</small>}
      {series.length > 0 && <div className={s.chartDates}><span>{series[0].date.slice(0, 10)}</span><span>{series.at(-1)!.date.slice(0, 10)}</span></div>}
    </div>
  </section>;
}
