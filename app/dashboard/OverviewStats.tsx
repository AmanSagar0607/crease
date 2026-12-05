'use client';

import { useId, useState } from 'react';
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
    <div className={s.totals}>{metrics.map(item => {
      const values = item.key === 'pageviews' ? pageviews.map(point => point.pageviews) : report.series.map(point => point[item.key as 'visitors' | 'sessions']);
      const max = Math.max(1, ...values);
      const points = values.map((value, index) => `${values.length === 1 ? 50 : index / (values.length - 1) * 100},${36 - value / max * 30}`).join(' ');
      const hatch = `${chartId}-${item.key}`;
      return <button type="button" key={item.key} aria-label={`${item.label}: ${display(report.metrics[item.key])}. Show metric`} aria-pressed={metric === item.key} onClick={() => setMetric(item.key)}>
        <span>{item.label}</span>
        {values.length ? <svg className={s.miniChart} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="currentColor" strokeWidth=".5" opacity=".4" /></pattern></defs>
          {values.length > 1 ? <><polygon points={`0,40 ${points} 100,40`} fill={`url(#${hatch})`} /><polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></> : <circle cx="50" cy={36 - values[0] / max * 30} r="2" fill="currentColor" />}
        </svg> : <small className={s.noTrend}>No daily data</small>}
      </button>;
    })}</div>
  </section>;
}
