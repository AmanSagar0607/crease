'use client';
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty';


import { useEffect, useId, useRef, useState } from 'react';
import { formatChartTime } from './chart-time';
import { Area, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { ChartTooltip as AgentTooltip } from './ai-traffic/AiTrafficChart';
import aiStyles from './ai-traffic/ai-traffic.module.css';
import type { PlotPoint } from './ai-traffic/data';
import AiProviderIcon from './ai-traffic/AiProviderIcon';
import { agentLabel } from './ai-traffic/data';
import { canonicalSeriesKey, resolveSeriesStyle } from './ai-traffic/series-theme';
import type { Period } from './ai-traffic/data';
import type { SeriesPoint } from './reporting';
import { AreaGradient } from './AreaGradient';
import styles from './traffic-chart.module.css';

const chartConfig: ChartConfig = {
  crawlerRequests: { label: 'Crawler requests', color: 'var(--foreground)' },
  visitors: { label: 'Visitors', color: 'var(--accent-line)' },
  sessions: { label: 'Sessions', color: 'var(--chart-muted)' },
  previous_visitors: { label: 'Previous visitors', color: 'var(--muted)' },
  previous_sessions: { label: 'Previous sessions', color: 'var(--muted)' },
};

type TrafficChartProps = {
  data: SeriesPoint[];
  ai?: Period | null;
  showHuman?: boolean;
  sparse?: boolean;
  animate?: boolean;
  animationActive?: boolean;
  reducedMotion?: boolean;
};

/** Reusable visitors, sessions, and prior-period chart for analytics reports. */
export default function TrafficChart({
  data,
  ai,
  showHuman = true,
  sparse = false,
  animate = false,
  animationActive = false,
  reducedMotion = false,
}: TrafficChartProps) {
  const [legendExpanded, setLegendExpanded] = useState(false);
  const [hoveredAgent, setHoveredAgent] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const highlightedAgent = hoveredAgent ?? selectedAgent;
  const legendId = useId();
  const legendRows = useRef<HTMLDivElement>(null);
  const [legendOverflow, setLegendOverflow] = useState(false);
  useEffect(() => {
    const rows = legendRows.current;
    if (!rows) return;
    const measure = () => {
      rows.style.setProperty('--legend-height', `${rows.scrollHeight}px`);
      const first = rows.firstElementChild as HTMLElement | null;
      setLegendOverflow(Boolean(first && rows.scrollHeight > first.offsetHeight + 2));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(rows);
    measure();
    return () => observer.disconnect();
  }, [ai, showHuman]);
  const [tooltipIndex, setTooltipIndex] = useState<number | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number }>();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipHovered = useRef(false);
  const keepTooltipOpen = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const closeTooltip = () => {
    keepTooltipOpen();
    closeTimer.current = setTimeout(() => {
      if (!tooltipHovered.current) setTooltipIndex(null);
    }, 180);
  };
  useEffect(() => {
    setTooltipIndex(null);
    tooltipHovered.current = false;
    return () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  }, [showHuman, data]);
  const gradientId = `traffic-visitors-${useId().replace(/:/g, '')}`;
  const hourly = data[0]?.date.includes('T');
  const bucketKey = (date: string) => new Date(date).toISOString().slice(0, hourly ? 13 : 10);
  const crawlerCounts = new Map<string, number>();
  const agents = new Map<string, { id: string; key: string; name: string; color: string; counts: Map<string, number> }>();
  for (const bucket of ai?.crawler_buckets ?? []) {
    const key = bucketKey(bucket.date);
    crawlerCounts.set(key, (crawlerCounts.get(key) ?? 0) + bucket.requests);
    const id = canonicalSeriesKey(bucket.crawler, 'bot', bucket.organization);
    let agent = agents.get(id);
    if (!agent) {
      agent = { id, key: `agent${agents.size}`, name: agentLabel(bucket.crawler), color: resolveSeriesStyle(id).accent, counts: new Map() };
      agents.set(id, agent);
    }
    agent.counts.set(key, (agent.counts.get(key) ?? 0) + bucket.requests);
  }
  const visibleBuckets = new Set(data.map(point => bucketKey(point.date)));
  const rankedAgents = [...agents.values()].map(agent => ({
    ...agent,
    count: [...agent.counts].reduce((total, [date, count]) => total + (visibleBuckets.has(date) ? count : 0), 0),
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const chartData = ai ? data.map(point => ({
    ...point,
    crawlerRequests: crawlerCounts.get(bucketKey(point.date)) ?? 0,
    ...Object.fromEntries([...agents.values()].map(agent => [agent.key, agent.counts.get(bucketKey(point.date)) ?? 0])),
  })) : data;
  const hasCrawlerTraffic = data.some(point => (crawlerCounts.get(bucketKey(point.date)) ?? 0) > 0);
  const hasTraffic = hasCrawlerTraffic || (showHuman && data.some((point) => point.visitors || point.sessions || point.previous_visitors || point.previous_sessions));
  const singleDay = data.length === 1;
  const shouldAnimate = animate && animationActive && !reducedMotion;

  if (!hasTraffic) {
    return <Empty className={styles.empty}><EmptyHeader><EmptyTitle>No traffic in this period</EmptyTitle><EmptyDescription>{ai === null ? 'Crawler time-series data is unavailable for this report.' : ai ? 'Activity will appear when visits or crawler requests are recorded.' : 'A chart will appear when your site receives visits.'}</EmptyDescription></EmptyHeader></Empty>;
  }

  return (
    <div className={styles.chartBody} onKeyDown={event => { if (event.key === "Escape") { tooltipHovered.current = false; keepTooltipOpen(); setTooltipIndex(null); setSelectedAgent(null); setHoveredAgent(null); } }}>
      {ai === null && <p className={styles.sparseNote}>Crawler time-series data is unavailable for this report.</p>}
      {ai?.truncated && <p className={styles.sparseNote}>Crawler counts show the loaded subset. Narrow the report dates for more detail.</p>}
      <div className={styles.legend} aria-label="Chart legend">
        {showHuman && <><span className={styles.visitors}><i aria-hidden="true" />Visitors</span>
        <span className={styles.sessions}><i aria-hidden="true" />Sessions</span></>}
        {ai && !showHuman && <div className={styles.agentLegend}>
          <div ref={legendRows} onFocusCapture={event => {
            if (event.target.getBoundingClientRect().bottom > event.currentTarget.getBoundingClientRect().bottom) setLegendExpanded(true);
          }} id={legendId} className={styles.agentLegendRows} data-expanded={legendExpanded || undefined}>
            {rankedAgents.map(agent => (
              <button key={agent.id} type="button" className={styles.agentLegendButton}
                data-muted={Boolean(highlightedAgent && highlightedAgent !== agent.id) || undefined}
                data-highlighted={highlightedAgent === agent.id || undefined}
                aria-pressed={selectedAgent === agent.id}
                onMouseEnter={() => setHoveredAgent(agent.id)} onMouseLeave={() => setHoveredAgent(null)}
                onFocus={() => setHoveredAgent(agent.id)} onBlur={() => setHoveredAgent(null)}
                onClick={() => setSelectedAgent(current => current === agent.id ? null : agent.id)}>
                <AiProviderIcon name={agent.id} size={18} />
                {agent.name}
              </button>
            ))}
          </div>
          {(legendOverflow || legendExpanded) && <button type="button" className={styles.legendToggle} aria-expanded={legendExpanded}
            aria-controls={legendId} onClick={() => setLegendExpanded(value => !value)}>
            {legendExpanded ? 'Less' : 'More'}
          </button>}
        </div>}
        {ai && <span><i className={styles.crawlerSwatch} aria-hidden="true" />Crawler requests{showHuman ? " (right axis)" : ""}</span>}
        {showHuman && <span className={styles.previous}><i aria-hidden="true" />Previous period</span>}
      </div>
      {showHuman && sparse && !singleDay && <p className={styles.sparseNote}>Activity is sparse in this period; markers show observed days.</p>}
      <div className={styles.plot}>
        <ChartContainer
          config={{ ...chartConfig, ...Object.fromEntries([...agents.values()].map(agent => [agent.key, { label: agent.name, color: agent.color }])) }}
          className={styles.chartContainer}
          role="group"
          aria-label={!showHuman ? "Crawler requests over time in UTC." : ai ? "Visitors and sessions on the left axis. Crawler requests on the right axis. Times in UTC." : "Visitors and sessions compared with the previous period. Times in UTC."}
        >
          <ComposedChart
            onMouseMove={state => {
              if (showHuman || !ai || tooltipHovered.current) return;
              const index = Number(state.activeTooltipIndex);
              if (state.activeTooltipIndex == null || !Number.isInteger(index)) return;
              keepTooltipOpen();
              setTooltipIndex(index);
              const x = state.activeCoordinate?.x;
              if (typeof x === 'number') setTooltipPosition({ x: Math.max(0, Math.min(x + 12, (legendRows.current?.clientWidth ?? 360) - 280)), y: 12 });
            }}
            onMouseLeave={closeTooltip}
            accessibilityLayer
            data={chartData}
            margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
          >
            <defs>
              {[...agents.values()].map(agent => <AreaGradient key={agent.key} id={`${gradientId}-${agent.key}`} color={agent.color} />)}
              <AreaGradient id={gradientId} color="var(--color-visitors)" />
              <AreaGradient id={`${gradientId}-sessions`} color="var(--color-sessions)" />
            </defs>
            <CartesianGrid stroke="var(--line)" strokeOpacity={0.72} strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="date"
              interval={Math.max(0, Math.ceil(data.length / 6) - 1)}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              tickFormatter={(date: string) => date.includes('T') ? new Date(date).toLocaleTimeString('en-US', {hour:'2-digit',hour12:false,timeZone:'UTC'}) : new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' })}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={32}
            />
            <YAxis
              hide={!showHuman}
              width={38}
              domain={[0, 'dataMax']}
              tickCount={5}
              allowDecimals={false}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            {ai && <YAxis yAxisId="crawler" orientation={showHuman ? "right" : "left"} width={34} domain={[0, (max: number) => Math.max(1, max)]}
              allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} />}
            {ai && showHuman && <Bar yAxisId="crawler" dataKey="crawlerRequests" name="Crawler requests" fill="var(--color-crawlerRequests)"
              fillOpacity={0.5} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />}
            {ai && !showHuman && [...agents.values()].map(agent => <Area key={agent.key} yAxisId="crawler"
              dataKey={agent.key} name={agent.name} type="monotone" stroke={agent.color}
              fill={`url(#${gradientId}-${agent.key})`} strokeWidth={highlightedAgent === agent.id ? 3 : 1.5} opacity={highlightedAgent && highlightedAgent !== agent.id ? .08 : 1} dot={singleDay} isAnimationActive={false} />)}
            {ai && !showHuman && <Line yAxisId="crawler" dataKey="crawlerRequests" name="Total requests" strokeOpacity={highlightedAgent ? .08 : 1}
              type="monotone" stroke="var(--foreground)" strokeWidth={2.5} dot={singleDay} isAnimationActive={false} />}
            <ChartTooltip
              position={ai && !showHuman ? tooltipPosition : undefined}
              active={ai && !showHuman && tooltipIndex !== null ? true : undefined}
              cursor={false}
              wrapperStyle={{ pointerEvents: "auto", zIndex: 20 }}
              reverseDirection={{ x: true }}
              content={ai && !showHuman ? ({ active, payload }) => {
                const point = tooltipIndex !== null ? chartData[tooltipIndex] : payload?.[0]?.payload;
                return <div className={aiStyles.overlay} onMouseEnter={() => { tooltipHovered.current = true; keepTooltipOpen(); }} onMouseLeave={() => { tooltipHovered.current = false; closeTooltip(); }}><AgentTooltip active={active || tooltipIndex !== null} inlineExpand hourly={hourly}
                  series={selectedAgent ? [...agents.values()].filter(agent => agent.id === selectedAgent) : [...agents.values()]} payload={point ? [{ payload: { ...point, total: selectedAgent ? Number(point[agents.get(selectedAgent)?.key ?? ""] ?? 0) : point.crawlerRequests, spike: false } as PlotPoint }] : []} /></div>;
              } : <ChartTooltipContent indicator="dot" labelFormatter={formatChartTime} />}
            />
            <Area
              hide={!showHuman}
              type="monotone"
              dataKey="sessions"
              name="Sessions"
              fill={`url(#${gradientId}-sessions)`}
              stroke="var(--color-sessions)"
              strokeWidth={2}
              dot={singleDay}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--paper)' }}
              isAnimationActive={shouldAnimate}
              animationDuration={900}
              animationEasing="ease-out"
            />
            <Line
              hide={!showHuman}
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
              hide={!showHuman}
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
            <Area
              hide={!showHuman}
              type="monotone"
              dataKey="visitors"
              name="Visitors"
              stroke="var(--color-visitors)"
              fill={`url(#${gradientId})`}
              strokeWidth={2.5}
              dot={sparse || singleDay ? { r: 3.5, strokeWidth: 2, fill: 'var(--paper)' } : false}
              activeDot={{ r: 5, strokeWidth: 2, fill: 'var(--paper)' }}
              isAnimationActive={shouldAnimate}
              animationBegin={200}
              animationDuration={1050}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ChartContainer>
      </div>
    </div>
  );
}
