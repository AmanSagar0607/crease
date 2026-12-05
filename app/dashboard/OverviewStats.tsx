'use client';

import { useState } from 'react';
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

export default function OverviewStats({ report }: { report: Report }) {
  const [metric, setMetric] = useState<Metric>('visitors');
  const label = metrics.find(item => item.key === metric)!.label;
  const value = report.metrics[metric];
  return <section className={s.card} aria-label="Overview statistics">
    <header className={s.header}><h3>Overview</h3>
      <Select value={metric} onValueChange={value => { if (metrics.some(item => item.key === value)) setMetric(value as Metric); }}>
        <SelectTrigger aria-label="Overview metric"><SelectValue /></SelectTrigger>
        <SelectContent>{metrics.map(item => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}</SelectContent>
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
    <div className={s.totals}>{metrics.map(item => <button type="button" key={item.key} aria-pressed={metric === item.key} onClick={() => setMetric(item.key)}><span>{item.label}</span><strong>{display(report.metrics[item.key])}</strong></button>)}</div>
  </section>;
}
