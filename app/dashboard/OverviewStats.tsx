'use client';

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Gauge } from '@/components/panelo-ui/blocks/stats/two/charts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MetricTrend from './MetricTrend';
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
  const label = metrics.find(item => item.key === metric)!.label;
  const value = report.metrics[metric];
  const reducedMotion = useReducedMotion();
  const series = metric === 'pageviews' ? pageviews.map(point => ({ date: point.date, value: point.pageviews })) : report.series.map(point => ({ date: point.date, value: point[metric] }));
  const max = Math.max(1, ...series.map(point => point.value));
  const points = series.length === 1
    ? [[0, 36 - series[0].value / max * 30], [100, 36 - series[0].value / max * 30]]
    : series.map((point, index) => [index / (series.length - 1) * 100, 36 - point.value / max * 30]);
  const path = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ');
  const hatch = chartId + '-trend';
  return <section className={s.card} aria-label="Overview statistics">
    <header className={s.header}><h3>Overview</h3>
      <Select value={metric} onValueChange={value => { if (metrics.some(item => item.key === value)) setMetric(value as Metric); }}>
        <SelectTrigger aria-label="Overview metric"><SelectValue /></SelectTrigger>
        <SelectContent className={s.metricMenu}>{metrics.map(item => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}</SelectContent>
      </Select>
    </header>
    <div className={s.gauge} role="img" aria-label={metric === 'visitors' ? `${value} unique visitors: ${report.metrics.new_visitors} new, ${report.metrics.returning_visitors} returning` : `${value} ${label} in this period`}>
      <Gauge parts={metric === 'visitors' ? [
        { id: 'new', value: report.metrics.new_visitors, color: 'var(--color-blue-500)' },
        { id: 'returning', value: report.metrics.returning_visitors, color: 'var(--color-teal-600)' },
      ] : [{ id: metric, value, color: metric === 'sessions' ? 'var(--color-cyan-500)' : 'var(--color-blue-500)' }]}
        goal={Math.max(1, metric === 'visitors' ? report.metrics.new_visitors + report.metrics.returning_visitors : value)} active={null} decorativeTail>
        <strong className={s.value}>{display(value)}</strong><span>{label}</span>
      </Gauge>
    </div>
    <div className={s.context}>
      {metric === 'visitors' ? <p className={s.breakdown}><span>{display(report.metrics.new_visitors)} new</span><span>{display(report.metrics.returning_visitors)} returning</span></p> : <p className={s.breakdown}>{metric === 'sessions' ? 'Sessions in this period' : 'Total page loads in this period'}</p>}
      <MetricTrend label={label} current={value} previous={report.previous[metric]} />
    </div>
    <div className={s.singleTrend} role="img" aria-label={`${label} daily trend, ${series.length} data points`}>
      <span className={s.trendLabel}>{label}</span>
      {series.length ? <motion.svg key={metric + report.start + report.end} className={s.fullChart} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"
        initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : .2 }}>
        <defs><pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="currentColor" strokeWidth=".5" opacity=".4" /></pattern></defs>
        <motion.path d={`${path} L100 40 L0 40 Z`} fill={`url(#${hatch})`} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : .35 }} />
        <motion.path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={reducedMotion ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : .4, ease: 'easeOut' }} />
      </motion.svg> : <small className={s.noTrend}>No daily data</small>}
      {series.length > 0 && <div className={s.chartDates}><span>{series[0].date.slice(0, 10)}</span><span>{series.at(-1)!.date.slice(0, 10)}</span></div>}
    </div>
  </section>;
}
