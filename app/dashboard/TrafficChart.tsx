'use client';
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty';


import { useId } from 'react';
import { formatChartTime } from './chart-time';
import { Area, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import type { SeriesPoint } from './reporting';
import styles from './traffic-chart.module.css';

const chartConfig: ChartConfig = {
  visitors: { label: 'Visitors', color: 'var(--accent-line)' },
  sessions: { label: 'Sessions', color: 'var(--chart-muted)' },
  previous_visitors: { label: 'Previous visitors', color: 'var(--muted)' },
  previous_sessions: { label: 'Previous sessions', color: 'var(--muted)' },
};

type TrafficChartProps = {
  data: SeriesPoint[];
  sparse?: boolean;
  animate?: boolean;
  animationActive?: boolean;
  reducedMotion?: boolean;
};

/** Reusable visitors, sessions, and prior-period chart for analytics reports. */
export default function TrafficChart({
  data,
  sparse = false,
  animate = false,
  animationActive = false,
  reducedMotion = false,
}: TrafficChartProps) {
  const gradientId = `traffic-visitors-${useId().replace(/:/g, '')}`;
  const hasTraffic = data.some((point) => point.visitors || point.sessions || point.previous_visitors || point.previous_sessions);
  const singleDay = data.length === 1;
  const shouldAnimate = animate && animationActive && !reducedMotion;

  if (!hasTraffic) {
    return <Empty className={styles.empty}><EmptyHeader><EmptyTitle>No traffic in this period</EmptyTitle><EmptyDescription>A chart will appear when your site receives visits.</EmptyDescription></EmptyHeader></Empty>;
  }

  return (
    <div className={styles.chartBody}>
      <div className={styles.legend} aria-label="Chart legend">
        <span className={styles.visitors}><i aria-hidden="true" />Visitors</span>
        <span className={styles.sessions}><i aria-hidden="true" />Sessions</span>
        <span className={styles.previous}><i aria-hidden="true" />Previous period</span>
      </div>
      {sparse && !singleDay && <p className={styles.sparseNote}>Activity is sparse in this period; markers show observed days.</p>}
      <div className={styles.plot}>
        <ChartContainer
          config={chartConfig}
          className={styles.chartContainer}
          role="group"
          aria-label="Visitors and sessions compared with the previous period. Hourly for a single day, daily for longer ranges. Times in UTC."
        >
          <ComposedChart
            accessibilityLayer
            data={data}
            margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-visitors)" stopOpacity={0.65} />
                <stop offset="100%" stopColor="var(--color-visitors)" stopOpacity={0.06} />
              </linearGradient>
              <linearGradient id={`${gradientId}-sessions`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-sessions)" stopOpacity={0.5} />
                <stop offset="95%" stopColor="var(--color-sessions)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--line)" strokeOpacity={0.72} vertical={false} />
            <XAxis
              dataKey="date"
              interval={Math.max(0, Math.ceil(data.length / 6) - 1)}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              tickFormatter={(date: string) => date.includes('T') ? new Date(date).toLocaleTimeString('en-US', {hour:'2-digit',hour12:false,timeZone:'UTC'}) : new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' })}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={16}
            />
            <YAxis
              width={38}
              domain={[0, 'dataMax']}
              tickCount={5}
              allowDecimals={false}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <ChartTooltip
              cursor={{ stroke: 'var(--lineStrong)', strokeDasharray: '3 4', strokeWidth: 1 }}
              reverseDirection={{ x: true }}
              content={<ChartTooltipContent indicator="dot" labelFormatter={formatChartTime} />}
            />
            {singleDay ? (
              <Bar dataKey="sessions" name="Sessions" fill="var(--color-sessions)" fillOpacity={0.6} maxBarSize={44} radius={[5, 5, 0, 0]} isAnimationActive={false} />
            ) : (
            <Area
              type="monotone"
              dataKey="sessions"
              name="Sessions"
              fill={`url(#${gradientId}-sessions)`}
              stroke="var(--color-sessions)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--paper)' }}
              isAnimationActive={shouldAnimate}
              animationDuration={900}
              animationEasing="ease-out"
            />
            )}
            <Line
              type="monotone"
              dataKey="previous_sessions"
              name="Previous sessions"
              stroke="var(--color-previous_sessions)"
              strokeDasharray="3 5"
              strokeOpacity={0.66}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={shouldAnimate}
              animationBegin={430}
              animationDuration={760}
              animationEasing="ease-out"
            />
            <Line
              type="monotone"
              dataKey="previous_visitors"
              name="Previous visitors"
              stroke="var(--color-previous_visitors)"
              strokeDasharray="5 5"
              strokeOpacity={0.78}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={shouldAnimate}
              animationBegin={500}
              animationDuration={820}
              animationEasing="ease-out"
            />
            {singleDay ? (
              <Bar dataKey="visitors" name="Visitors" fill="var(--color-visitors)" fillOpacity={0.65} maxBarSize={44} radius={[5, 5, 0, 0]} isAnimationActive={false} />
            ) : (
            <Area
              type="monotone"
              dataKey="visitors"
              name="Visitors"
              stroke="var(--color-visitors)"
              fill={`url(#${gradientId})`}
              strokeWidth={2.5}
              dot={sparse ? { r: 3.5, strokeWidth: 2, fill: 'var(--paper)' } : false}
              activeDot={{ r: 5, strokeWidth: 2, fill: 'var(--paper)' }}
              isAnimationActive={shouldAnimate}
              animationBegin={200}
              animationDuration={1050}
              animationEasing="ease-out"
            />
            )}
          </ComposedChart>
        </ChartContainer>
      </div>
    </div>
  );
}
