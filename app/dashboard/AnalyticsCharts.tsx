'use client';

import { SketchedGraph } from '@/components/ui/sketched-graph';

type Point = { date: string; events: number; pageviews: number; visitors: number; sessions: number };
type Metrics = { events: number; pageviews: number; visitors: number; sessions: number };

export default function AnalyticsCharts({ series, metrics }: { series: Point[]; metrics: Metrics }) {
  return <SketchedGraph
    title="Traffic over time"
    description="Daily totals"
    data={series.map(point => ({
      label: new Date(`${point.date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      primary: point.pageviews,
      secondary: point.visitors,
    }))}
    primaryLabel="Page views"
    secondaryLabel="Visitors"
    surplusLabel="Page views above visitors"
    totals={[
      { label: 'Visitors', value: metrics.visitors.toLocaleString() },
      { label: 'Page views', value: metrics.pageviews.toLocaleString() },
      { label: 'Sessions', value: metrics.sessions.toLocaleString() },
      { label: 'Events', value: metrics.events.toLocaleString() },
    ]}
  />;
}
