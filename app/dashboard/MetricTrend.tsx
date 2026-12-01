'use client';

import { useId } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Area, AreaChart, XAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { compareLabel } from './reporting';
import s from './metric-trend.module.css';

type Props = {
  label: string;
  current: number | null;
  previous: number | null;
  values?: { date: string; value: number }[];
};

/** Uses period totals for direction and observed daily values for the curve. */
export default function MetricTrend({ label, current, previous, values }: Props) {
  const id = `metric-${useId().replace(/:/g, '')}`;
  const direction = current == null || previous == null || current === previous
    ? 'neutral' : current < previous ? 'negative' : 'positive';
  const hasSeries = values && values.length > 0 && values.some((point) => point.value > 0);

  return (
    <div className={s.trend} data-direction={direction}>
      <div className={s.comparison}>
        {direction === 'negative' ? <ArrowDownRight aria-hidden="true" /> : direction === 'positive' ? <ArrowUpRight aria-hidden="true" /> : <Minus aria-hidden="true" />}
        {compareLabel(current, previous)}
      </div>
      {hasSeries ? (
        <ChartContainer config={{ value: { label, color: 'var(--trend-color)' } }} className={s.sparkline} role="group" aria-label={`${label}: daily trend for the selected period`}>
          <AreaChart accessibilityLayer data={values} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis dataKey="date" hide />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" labelFormatter={(date) => String(date)} />} />
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--trend-color)" stopOpacity={0.22} /><stop offset="100%" stopColor="var(--trend-color)" stopOpacity={0.015} /></linearGradient></defs>
            <Area dataKey="value" type="monotone" stroke="var(--trend-color)" strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} dot={values.length === 1 ? { r: 3 } : false} activeDot={{ r: 4, stroke: 'var(--paper)', strokeWidth: 2 }} />
          </AreaChart>
        </ChartContainer>
      ) : values ? <p className={s.note}>{current === 0 ? 'No activity in this period' : 'Daily breakdown unavailable'}</p> : null}
    </div>
  );
}
