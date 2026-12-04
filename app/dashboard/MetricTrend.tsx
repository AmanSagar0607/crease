'use client';

import { useMemo } from 'react';
import { formatChartTime } from './chart-time';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Bar, Cell, ComposedChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { compareLabel } from './reporting';
import s from './metric-trend.module.css';

type Props = {
  label: string;
  current: number | null;
  previous: number | null;
  values?: { date: string; value: number }[];
};

/** Bucket volumes remain separate from deduplicated period totals. */
export default function MetricTrend({ label, current, previous, values }: Props) {
  const direction = current == null || previous == null || current === previous
    ? 'neutral' : current < previous ? 'negative' : 'positive';


  const activity = useMemo(() => {
    if (!values?.length) return null;
    const peak = values.reduce((best, point) => point.value > best.value ? point : best, values[0]);
    const active = values.filter(point => point.value > 0).length;
    return { peak, active, buckets: values.length, hourly: values[0].date.includes('T') };
  }, [values]);
  return (
    <div className={s.trend} data-direction={direction}>
      <div className={s.comparison}>
        {direction === 'negative' ? <ArrowDownRight aria-hidden="true" /> : direction === 'positive' ? <ArrowUpRight aria-hidden="true" /> : <Minus aria-hidden="true" />}
        {compareLabel(current, previous)}
      </div>
      {values?.length ? (
        <ChartContainer config={{ value: { label, color: 'var(--trend-color)' } }} className={s.sparkline} role="group" aria-label={`${label}: activity by report bucket; use arrow keys to inspect values`}>
          <ComposedChart accessibilityLayer data={values.map(point => ({ ...point, tick: 1 }))} barCategoryGap="22%" margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis dataKey="date" hide />
            <YAxis hide domain={[0, 1]} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" labelFormatter={formatChartTime} formatter={(_value, _name, item) => <span>{label}: {Number(item.payload.value).toLocaleString()}</span>} />} />
            <Bar dataKey="tick" name={label} radius={[2, 2, 0, 0]} maxBarSize={12}
              isAnimationActive="auto" animationDuration={380} animationEasing="ease-out">
              {values.map(point => <Cell key={point.date}
                fill={point.value === 0 ? 'var(--border)' : point.date === activity?.peak.date ? 'var(--destructive)' : 'var(--info)'}
                fillOpacity={point.value > 0 ? .85 : .12} />)}
            </Bar>
          </ComposedChart>
        </ChartContainer>
      ) : values ? <p className={s.note}>{current === 0 ? 'No activity in this period' : 'Daily breakdown unavailable'}</p> : null}
      {activity && <p className={s.insight}>
        {activity.active
          ? <>Peak <strong>{activity.peak.value.toLocaleString()}</strong> · {formatChartTime(activity.peak.date)}<span>{activity.active} of {activity.buckets} {activity.hourly ? 'hours' : 'days'} active</span></>
          : 'No activity in this period'}
      </p>}
    </div>
  );
}
