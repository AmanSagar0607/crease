'use client';

import { useId } from 'react';
import { Area, AreaChart } from 'recharts';
import { ChartContainer } from '@/components/ui/chart';
import { compareLabel } from './reporting';
import s from './metric-trend.module.css';

type Props = {
  label: string;
  current: number | null;
  previous: number | null;
  values?: number[];
};

/** Uses period totals for direction and observed daily values for the curve. */
export default function MetricTrend({ label, current, previous, values }: Props) {
  const id = `metric-${useId().replace(/:/g, '')}`;
  const direction = current == null || previous == null || current === previous
    ? 'neutral' : current < previous ? 'negative' : 'positive';
  const hasSeries = values && values.length > 1 && values.some((value) => value > 0);

  return (
    <div className={s.trend} data-direction={direction}>
      <div className={s.comparison}>
        <span aria-hidden="true">{direction === 'negative' ? '↘' : direction === 'positive' ? '↗' : '—'}</span>
        {compareLabel(current, previous)}
      </div>
      {hasSeries ? (
        <ChartContainer config={{ value: { label, color: 'var(--trend-color)' } }} className={s.sparkline} role="img" aria-label={`${label}: daily trend for the selected period`}>
          <AreaChart data={values.map((value) => ({ value }))} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--trend-color)" stopOpacity={0.22} /><stop offset="100%" stopColor="var(--trend-color)" stopOpacity={0.015} /></linearGradient></defs>
            <Area dataKey="value" type="monotone" stroke="var(--trend-color)" strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} dot={false} />
          </AreaChart>
        </ChartContainer>
      ) : values ? <p className={s.note}>No activity in this period</p> : null}
    </div>
  );
}
