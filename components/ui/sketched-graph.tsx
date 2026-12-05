'use client';

import { useId } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import s from './sketched-graph.module.css';

export type SketchedGraphPoint = { label: string; primary: number; secondary: number };
export type SketchedGraphProps = {
  title: string;
  description?: string;
  data: SketchedGraphPoint[];
  primaryLabel: string;
  secondaryLabel: string;
  surplusLabel: string;
  unit?: string;
  totals?: { label: string; value: string; description?: string }[];
  className?: string;
};

/** Inserts intersections so hatching stops exactly where the two linear series cross. */
export function sketchedGraphData(data: SketchedGraphPoint[]) {
  const points: { x: number; primary: number; secondary: number; surplus: [number, number] }[] = [];
  data.forEach((point, index) => {
    const previous = data[index - 1];
    if (previous) {
      const before = previous.primary - previous.secondary;
      const after = point.primary - point.secondary;
      if (before * after < 0) {
        const ratio = before / (before - after);
        const value = previous.primary + (point.primary - previous.primary) * ratio;
        points.push({ x: index - 1 + ratio, primary: value, secondary: value, surplus: [value, value] });
      }
    }
    points.push({ x: index, primary: point.primary, secondary: point.secondary, surplus: [point.secondary, Math.max(point.primary, point.secondary)] });
  });
  return points;
}

export function SketchedGraph({ title, description, data, primaryLabel, secondaryLabel, surplusLabel, unit = '', totals, className }: SketchedGraphProps) {
  const id = useId().replace(/:/g, '');
  const hatchId = `sketched-hatch-${id}`;
  const headingId = `sketched-heading-${id}`;
  const config = {
    primary: { label: primaryLabel, color: 'var(--foreground)' },
    secondary: { label: secondaryLabel, color: 'var(--muted-foreground)' },
  };
  return <section className={`${s.root} ${className ?? ''}`} aria-labelledby={headingId}>
    <header className={s.header}>
      <div><h3 id={headingId}>{title}</h3>{description && <p>{description}</p>}</div>
      <ul className={s.legend} aria-label="Chart legend">
        <li><i className={s.solid} aria-hidden="true" />{primaryLabel}</li>
        <li><i className={s.dashed} aria-hidden="true" />{secondaryLabel}</li>
        <li><i className={s.hatched} aria-hidden="true" />{surplusLabel}</li>
      </ul>
    </header>
    {data.length ? <ChartContainer config={config} className={s.chart} aria-label={`${primaryLabel} and ${secondaryLabel}. Hatched areas show ${surplusLabel.toLowerCase()}.`}>
      <ComposedChart accessibilityLayer data={sketchedGraphData(data)} margin={{ top: 16, right: 16, left: 0, bottom: 4 }}>
        <defs><pattern id={hatchId} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="var(--foreground)" strokeWidth=".6" opacity=".65" /></pattern></defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis type="number" dataKey="x" domain={[0, Math.max(1, data.length - 1)]} ticks={data.map((_, index) => index)} interval="preserveStartEnd" minTickGap={36} tickFormatter={index => data[index]?.label ?? ''} axisLine={false} tickLine={false} />
        <YAxis width={40} domain={[0, 'auto']} tickLine={false} axisLine={false} />
        <Area type="linear" dataKey="secondary" fill="var(--muted-foreground)" fillOpacity={.09} stroke="none" isAnimationActive={false} tooltipType="none" />
        <Area type="linear" dataKey="primary" fill="var(--foreground)" fillOpacity={.12} stroke="none" isAnimationActive={false} tooltipType="none" />
        <Area type="linear" dataKey="surplus" fill={`url(#${hatchId})`} stroke="none" isAnimationActive={false} tooltipType="none" />
        <Line type="linear" dataKey="secondary" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
        <Line type="linear" dataKey="primary" stroke="var(--foreground)" strokeWidth={2} dot={data.length === 1} activeDot={{ r: 4 }} isAnimationActive={false} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => data[Math.round(Number(payload?.[0]?.payload?.x))]?.label ?? ''} formatter={(value, name) => <><span>{name === 'primary' ? primaryLabel : secondaryLabel}</span><strong>{Number(value).toLocaleString()} {unit}</strong></>} />} />
      </ComposedChart>
    </ChartContainer> : <p className={s.empty}>No activity in this period.</p>}
    {totals && totals.length > 0 && <dl className={s.totals}>{totals.map(total => <div key={total.label}><dt>{total.label}</dt><dd>{total.value}</dd>{total.description && <p>{total.description}</p>}</div>)}</dl>}
  </section>;
}
