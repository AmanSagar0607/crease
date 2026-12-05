'use client';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent as Pointer } from 'react';
import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { ChartTooltip, bucketLabel, type ChartSeries } from './AiTrafficChart';
import type { PlotPoint, ViewState } from './data';
import { clampWindow, DAY, downsample, HOUR, niceDomain, panWindow, scaleValue, summarySentence, trimSeries, zoomWindow, type WindowRange } from './chart-model';
import s from './ai-traffic.module.css';
import { AreaGradient, areaGradientStops } from '../AreaGradient';
import OverviewRange from './OverviewRange';

type Props = {
  hideTimeline?: boolean;
  points: PlotPoint[]; overview: PlotPoint[]; series: ChartSeries[]; sourceBuckets: {id:string;dates:number[]}[]; highlighted: string | null; onHighlight: (id: string | null) => void;
  metric: string; granularity: string; chartRef: React.RefObject<HTMLDivElement | null>; view: ViewState;
  update: (changes: Partial<ViewState>) => void; full: WindowRange; fitted: WindowRange; window: WindowRange; onWidth: (width: number) => void;
};

function CanvasPlot({ points, series, max, type, stacked, highlighted }: { points: PlotPoint[]; series: ChartSeries[]; max: number; type: string; stacked: boolean; highlighted: string | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect(), ratio = devicePixelRatio || 1;
      canvas.width = width * ratio; canvas.height = height * ratio;
      const ctx = canvas.getContext('2d'); if (!ctx || !points.length) return;
      ctx.scale(ratio, ratio);
      const x = (index: number) => 40 + index / Math.max(1, points.length - 1) * (width - 58);
      const y = (value: number) => height - 35 - value / max * (height - 50);
      const style = getComputedStyle(canvas); ctx.strokeStyle = style.getPropertyValue('--ai-line');
      for (let tick = 0; tick <= 4; tick++) { ctx.beginPath(); ctx.moveTo(40, y(max * tick / 4)); ctx.lineTo(width - 18, y(max * tick / 4)); ctx.stroke(); }
      const accumulated = new Float64Array(points.length);
      for (const row of [...series, { id: 'total', key: 'draw_total', name: 'Total', color: 'var(--ai-ink)' }]) {
        const probe = document.createElement('span'); probe.style.color = row.color; canvas.parentElement?.append(probe);
        ctx.strokeStyle = ctx.fillStyle = getComputedStyle(probe).color; probe.remove();
        ctx.lineWidth = row.id === 'total' ? 2.5 : 2; ctx.globalAlpha = highlighted && highlighted !== row.id ? .2 : 1;
        if (type === 'bars' && row.id !== 'total') {
          points.forEach((point, index) => { const value = Number(point[row.key] || 0), base = stacked ? accumulated[index] : 0; const barWidth = Math.max(1, (width - 58) / points.length / (stacked ? 1 : series.length)); ctx.fillRect(x(index) + (stacked ? 0 : series.indexOf(row) * barWidth), y(base + value), barWidth, y(base) - y(base + value)); if (stacked) accumulated[index] += value; });
        } else {
          ctx.beginPath(); let previous: { x: number; y: number } | null = null;
          points.forEach((point, index) => { if (point[row.key] === undefined) { previous = null; return; } const value = Number(point[row.key]) + (type === 'area' && row.id !== 'total' ? accumulated[index] : 0); const next = { x: x(index), y: y(value) };
            if (previous) {
              const middle = (previous.x + next.x) / 2;
              ctx.bezierCurveTo(middle, previous.y, middle, next.y, next.x, next.y);
            } else ctx.moveTo(next.x, next.y);
            previous = next; });
          if (type === 'area' && row.id !== 'total') { for (let index = points.length - 1; index >= 0; index--) ctx.lineTo(x(index), y(accumulated[index])); ctx.closePath();
            const gradient = ctx.createLinearGradient(0, 15, 0, height - 35);
            for (const { offset, opacity } of areaGradientStops) {
              gradient.addColorStop(offset, `color-mix(in srgb, ${ctx.strokeStyle} ${opacity * 100}%, transparent)`);
            }
            ctx.fillStyle = gradient;
            ctx.fill(); points.forEach((point, index) => accumulated[index] += Number(point[row.key] || 0)); } else ctx.stroke();
        }
      }
    };
    draw(); const observer = new ResizeObserver(draw); observer.observe(canvas); return () => observer.disconnect();
  }, [points, series, max, type, stacked, highlighted]);
  return <canvas ref={ref} className={s.denseCanvas} aria-hidden="true" />;
}

export default function ExplorerChart({ points, overview, series, sourceBuckets, highlighted, onHighlight, metric, granularity, chartRef, view, update, full, fitted, window: range, onWidth, hideTimeline }: Props) {
  const gradientId = useId();
  const [previewRange, setPreviewRange] = useState<WindowRange | null>(null);
  const displayedRange = previewRange ?? range;
  const [keyboard, setKeyboard] = useState<number | null>(null), [reduced, setReduced] = useState(false), [pixels, setPixels] = useState(720), [announcement, setAnnouncement] = useState(''), [tablePage, setTablePage] = useState(0);
  const root = useRef<HTMLDivElement>(null), plot = useRef<HTMLDivElement>(null), selection = useRef<HTMLDivElement>(null), hover = useRef<HTMLDivElement>(null), crosshair = useRef<HTMLDivElement>(null);
  const hovered = useRef<number | null>(null), frame = useRef(0), draft = useRef(range), pointers = useRef(new Map<number, number>());
  const drag = useRef<{ x: number; start: WindowRange; kind: 'pan' | 'box'; distance?: number; moved: boolean } | null>(null);
  const timezone = view.timezone === 'UTC' ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone;
  const hourly = granularity === 'hour', bucket = hourly ? HOUR : granularity === 'week' ? 7 * DAY : granularity === 'month' ? 31 * DAY : DAY;
  const minimum = 6 * (view.granularity === 'day' ? DAY : view.granularity === 'week' ? 7 * DAY : HOUR);
  const visible = useMemo(() => points.filter((point, index) => Date.parse(point.date) < displayedRange.to && (points[index + 1] ? Date.parse(points[index + 1].date) : Date.parse(point.date) + bucket) > displayedRange.from), [points, displayedRange, bucket]);
  const type = view.chartType === 'auto' ? 'area' : view.chartType, stacked = (series.length > 3 || type === 'area') && !(view.fitSelection && view.pinned);
  const rendered = useMemo(() => {
    const trims = new Map(series.map(row => [row.key, trimSeries(visible, row.key)])), totalTrim = trimSeries(visible, 'total');
    return visible.map((point, index) => {
      const next: PlotPoint = { ...point, raw_total: point.total, total: scaleValue(point.total, point.total, view.scale), previous: scaleValue(point.previous, point.previous, view.scale) };
      if (totalTrim[index] !== null) next.draw_total = next.total;
      let cumulative = 0;
      for (const row of series) { const value = Number(point[row.key] || 0); next[`raw_${row.key}`] = value; if (type === 'lines' && trims.get(row.key)?.[index] === null) delete next[row.key]; else next[row.key] = view.scale === 'sqrt' && stacked && type !== 'lines' ? Math.sqrt(cumulative + value) - Math.sqrt(cumulative) : scaleValue(value, point.total, view.scale); cumulative += value; }
      return next;
    });
  }, [visible, series, type, view.scale, stacked]);
  const domain = useMemo(() => {
    let max = 0; const pin = view.fitSelection && view.pinned ? series.find(row => row.id === view.pinned) : null;
    for (const point of rendered) { const values = series.map(row => Number(point[row.key] || 0)); max = Math.max(max, pin ? Number(point[pin.key] || 0) : Math.max(point.total, view.compare ? point.previous : 0, stacked && type !== 'lines' ? values.reduce((a, b) => a + b, 0) : 0, ...values)); }
    return view.scale === 'share' ? { max: 100, ticks: [0, 25, 50, 75, 100] } : niceDomain(max);
  }, [rendered, series, view.fitSelection, view.pinned, view.scale, view.compare, stacked, type]);
  const sampled = useMemo(() => downsample(rendered, pixels, ['total', ...series.map(row => row.key)]), [rendered, pixels, series]);
  const dense = rendered.length > 2000, active = keyboard === null ? null : visible[keyboard], nonempty = visible.filter(point => point.total > 0).length;
  const label = (value: number, hour = hourly) => bucketLabel(new Date(value).toISOString(), hour, timezone);
  const rangeLabel = (value: WindowRange) => `${label(value.from)} – ${label(value.to - 1)}`;
  const visibleStarts = useMemo(() => new Set(visible.map(point => Date.parse(point.date))), [visible]);
  const summary = summarySentence(visible, sourceBuckets.filter(row => row.dates.some(date => visibleStarts.has(date))).length, metric, granularity, timezone);
  const commit = useCallback((value: WindowRange) => { const next = clampWindow(value, full, minimum); draft.current = next; update({ from: new Date(next.from).toISOString(), to: new Date(next.to).toISOString() }); }, [update, full, minimum]);
  const fit = () => update({ windowMode: 'fit', from: null, to: null });
  const zoom = (factor: number, anchor?: number) => commit(zoomWindow(draft.current, full, factor, anchor, minimum));
  const seeAll = () => { update({ expandOther: true }); root.current?.parentElement?.querySelector<HTMLButtonElement>('[data-series] button')?.focus(); };
  useEffect(() => { draft.current = range; setKeyboard(null); setTablePage(0); }, [range]);
  useEffect(() => { const timer = setTimeout(() => setAnnouncement(`Showing ${rangeLabel(range)}`), 180); return () => clearTimeout(timer); }, [range, timezone, hourly]);
  useEffect(() => { const media = window.matchMedia('(prefers-reduced-motion: reduce)'); const read = () => setReduced(media.matches); read(); media.addEventListener('change', read); return () => media.removeEventListener('change', read); }, []);
  useEffect(() => { if (!root.current) return; const observer = new ResizeObserver(([entry]) => { setPixels(entry.contentRect.width); onWidth(entry.contentRect.width); }); observer.observe(root.current); return () => { observer.disconnect(); cancelAnimationFrame(frame.current); }; }, [onWidth]);
  useEffect(() => {
    const element = plot.current; if (!element) return;
    const wheel = (event: WheelEvent) => { if (!event.ctrlKey && !event.metaKey) return; event.preventDefault(); const rect = element.getBoundingClientRect(), fraction = Math.max(0, Math.min(1, (event.clientX - rect.left - 40) / Math.max(1, rect.width - 58))); const value = draft.current; const next = zoomWindow(value, full, event.deltaY > 0 ? 2 : .5, value.from + fraction * (value.to - value.from), minimum); draft.current = next; cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(() => commit(next)); };
    element.addEventListener('wheel', wheel, { passive: false }); return () => element.removeEventListener('wheel', wheel);
  }, [full, minimum, commit]);
  const showHover = (clientX: number) => {
    if (!plot.current || !visible.length || !hover.current || !crosshair.current) return;
    const rect = plot.current.getBoundingClientRect(), fraction = Math.max(0, Math.min(1, (clientX - rect.left - 40) / Math.max(1, rect.width - 58)));
    const index = Math.min(visible.length - 1, Math.round(fraction * (visible.length - 1))), point = visible[index]; hovered.current = index;
    const x = 40 + index / Math.max(1, visible.length - 1) * (rect.width - 58); crosshair.current.style.left = `${x}px`; crosshair.current.hidden = false;
    if (dense) { hover.current.textContent = `${label(Date.parse(point.date), true)} · ${series.filter(row => Number(point[row.key]) > 0).slice(0, 5).map(row => `${row.name}: ${point[row.key]}`).join(' · ')} · Total ${point.total}`; hover.current.style.left = `${Math.max(0, Math.min(rect.width - 230, x + 12))}px`; hover.current.hidden = false; }
  };
  const start = (event: Pointer<HTMLDivElement>, kind: 'pan' | 'box') => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button,a')) return;
    pointers.current.set(event.pointerId, event.clientX); event.currentTarget.setPointerCapture(event.pointerId); const xs = [...pointers.current.values()];
    drag.current = { x: event.clientX, start: draft.current, kind: event.shiftKey && kind === 'pan' ? 'box' : kind, moved: false, distance: xs.length === 2 ? Math.abs(xs[0] - xs[1]) : undefined };
  };
  const move = (event: Pointer<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(() => showHover(event.clientX)); return; }
    pointers.current.set(event.pointerId, event.clientX); const dx = event.clientX - current.x;
    if (Math.abs(dx) < 4 && !current.moved) return; current.moved = true;
    const element = plot.current; if (!element) return;
    const rect = element.getBoundingClientRect(), width = Math.max(1, rect.width - 58), xs = [...pointers.current.values()];
    let next = current.start;
    if (xs.length === 2 && current.distance) next = zoomWindow(current.start, full, current.distance / Math.max(1, Math.abs(xs[0] - xs[1])), undefined, minimum);
    else if (current.kind === 'pan') { next = panWindow(current.start, full, -dx / width * (current.start.to - current.start.from)); if (chartRef.current) chartRef.current.style.transform = `translateX(${dx}px)`; }
    else if (current.kind === 'box') { if (selection.current) { selection.current.hidden = false; selection.current.style.left = `${Math.min(current.x, event.clientX) - rect.left}px`; selection.current.style.width = `${Math.abs(dx)}px`; } return; }
    draft.current = next;
  };
  const end = (event: Pointer<HTMLDivElement>, cancelled = false) => {
    const current = drag.current; pointers.current.delete(event.pointerId); if (pointers.current.size) return; drag.current = null;
    if (selection.current) selection.current.hidden = true; if (chartRef.current) chartRef.current.style.transform = '';
    if (!current || cancelled) { draft.current = range; return; }
    if (current.kind === 'box' && current.moved && plot.current) { const rect = plot.current.getBoundingClientRect(), width = Math.max(1, rect.width - 58); const at = (x: number) => current.start.from + Math.max(0, Math.min(1, (x - rect.left - 40) / width)) * (current.start.to - current.start.from); commit({ from: at(Math.min(current.x, event.clientX)), to: at(Math.max(current.x, event.clientX)) }); }
    else if (current.moved) commit(draft.current);
  };
  const tick = (value: number) => view.scale === 'sqrt' ? Number((value * value).toFixed(2)).toLocaleString() : view.scale === 'share' ? `${value}%` : value.toLocaleString();
  const bucketEnd = (point: PlotPoint) => points[points.findIndex(row => row.date === point.date) + 1]?.date ?? new Date(Math.min(full.to, Date.parse(point.date) + bucket)).toISOString();
  const timelineControls = (
    <ButtonGroup className={s.timelineControls} aria-label="Timeline range and zoom">
      <Button type="button" variant="outline" size="sm" disabled={range.from === full.from && range.to === full.to} onClick={() => update({ windowMode: 'full', from: null, to: null })}>Full range</Button>
      <Button type="button" variant="outline" size="icon-sm" title="Zoom out" aria-label="Zoom out" disabled={range.to - range.from >= full.to - full.from} onClick={() => zoom(2)}>−</Button>
      <Button type="button" variant="outline" size="icon-sm" title="Zoom in" aria-label="Zoom in" disabled={range.to - range.from <= minimum} onClick={() => zoom(.5)}>+</Button>
      <Button type="button" variant="outline" size="sm" title="Fit to activity" onClick={fit}>Fit</Button>
    </ButtonGroup>
  );
  return <div ref={root} className={s.chartColumn}>
    <p className={s.viewSummary}>{summary}</p>
    <div className={s.chartCaption}><span>{view.scale === 'share' ? 'Share of total (%)' : `${metric === 'requests' ? 'Requests' : metric} per ${granularity}`}{view.scale === 'sqrt' && ' · sqrt scale'}</span><span>{hourly ? 'Hourly' : granularity === 'week' ? 'Weekly' : granularity === 'month' ? 'Monthly' : 'Daily'} · {timezone}</span></div>
    <div ref={plot} className={s.plotViewport} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) delete event.currentTarget.dataset.pointerFocus; }} tabIndex={0} role="img" aria-label={`${summary}. Plus and minus zoom, arrows pan, Shift and arrows inspect, Home resets, Enter pins.`} onPointerDown={event => { event.currentTarget.dataset.pointerFocus = 'true'; start(event, 'pan'); }} onPointerMove={move} onPointerUp={end} onPointerCancel={event => end(event, true)} onPointerLeave={() => { if (hover.current) hover.current.hidden = true; if (crosshair.current) crosshair.current.hidden = true; }} onDoubleClick={event => { const rect = event.currentTarget.getBoundingClientRect(); zoom(.5, range.from + Math.max(0, Math.min(1, (event.clientX - rect.left - 40) / Math.max(1, rect.width - 58))) * (range.to - range.from)); }} onKeyDown={event => {
      delete event.currentTarget.dataset.pointerFocus;
      if ((event.target as HTMLElement).closest('button,a')) return;
      if (event.key === 'Escape') { drag.current = null; pointers.current.clear(); draft.current = range; if (selection.current) selection.current.hidden = true; if (chartRef.current) chartRef.current.style.transform = ''; setKeyboard(null); return; }
      if (!['+', '=', '-', 'ArrowLeft', 'ArrowRight', 'Home', 'Enter'].includes(event.key)) return; event.preventDefault();
      if (event.key === '+' || event.key === '=') zoom(.5, hovered.current !== null && visible[hovered.current] ? Date.parse(visible[hovered.current].date) : undefined);
      else if (event.key === '-') zoom(2); else if (event.key === 'Home') fit();
      else if (event.key === 'Enter') { const point = visible[keyboard ?? hovered.current ?? 0], row = point && [...series].filter(row => row.id !== '__other').sort((a, b) => Number(point[b.key] || 0) - Number(point[a.key] || 0))[0]; if (row) update({ pinned: view.pinned === row.id ? null : row.id }); }
      else if (event.shiftKey) setKeyboard(index => Math.max(0, Math.min(visible.length - 1, (index ?? -1) + (event.key === 'ArrowRight' ? 1 : -1))));
      else commit(panWindow(range, full, (event.key === 'ArrowRight' ? 1 : -1) * (range.to - range.from) / 4));
    }}>
      <div className={s.chart} ref={chartRef}>{dense ? <CanvasPlot points={sampled} series={series} max={domain.max} type={type} stacked={stacked} highlighted={highlighted} /> : <ResponsiveContainer width="100%" height="100%" minWidth={0}><ComposedChart data={sampled} margin={{ top: 15, right: 14, left: -10, bottom: 0 }} accessibilityLayer={false}>
        <defs>{type === 'area' && series.map(row => <AreaGradient key={row.id} id={`${gradientId}-${row.key}`} color={row.color} />)}</defs>
        <CartesianGrid vertical={false} stroke="var(--ai-line)" strokeOpacity={0.72} /><XAxis dataKey="date" tickFormatter={value => bucketLabel(String(value), hourly, timezone)} minTickGap={35} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--ai-muted)' }} tickMargin={12} /><YAxis allowDecimals={view.scale === 'sqrt'} domain={[0, domain.max]} ticks={domain.ticks} tickFormatter={tick} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--ai-muted)' }} allowDataOverflow={view.fitSelection} /><ReferenceLine y={0} stroke="var(--ai-line)" strokeWidth={1} />
        <Tooltip allowEscapeViewBox={{ x: false, y: false }} cursor={false} content={({ active, payload }) => { const point = hovered.current !== null ? visible[hovered.current] : payload?.[0]?.payload as PlotPoint | undefined; return <ChartTooltip active={active} payload={point ? [{ payload: point }] : []} series={series} hourly={hourly} timezone={timezone} bucketEnd={point ? bucketEnd(point) : undefined} onSeeAll={seeAll} />; }} wrapperStyle={{ zIndex: 10, outline: 'none', pointerEvents: 'auto' }} />
        {active && <ReferenceLine x={active.date} stroke="var(--ai-muted)" strokeDasharray="3 3" />}{view.compare && <Line type="monotone" dataKey="previous" stroke="var(--ai-muted)" strokeWidth={1.5} strokeDasharray="5 5" dot={false} isAnimationActive={false} />}
        {series.map((row, index) => { const opacity = highlighted && highlighted !== row.id ? view.pinned ? .12 : .2 : 1; const shared = { className: `ai-series-${row.key}`, dataKey: row.key, name: row.name, stroke: row.color, fill: row.color, strokeOpacity: opacity, fillOpacity: opacity, isAnimationActive: !reduced && !previewRange, animationDuration: 200, onMouseEnter: () => onHighlight(row.id), onMouseLeave: () => onHighlight(null) };
          if (type === 'bars') return <Bar key={row.id} {...shared} stackId={stacked ? 'sources' : undefined} maxBarSize={36} />;
          if (type === 'area') return <Area key={row.id} {...shared} type="monotone" stackId={stacked ? 'sources' : undefined} fill={`url(#${gradientId}-${row.key})`} fillOpacity={opacity} strokeWidth={1.5} dot={visible.length === 1} />;
          return <Line key={row.id} {...shared} type="monotone" strokeWidth={2} strokeDasharray={index % 3 === 1 ? '6 3' : index % 3 === 2 ? '2 3' : undefined} dot={visible.length === 1} activeDot={{ r: 5 }} connectNulls={false}>{index < 3 && pixels > 600 && <LabelList dataKey={row.key} content={props => { let last = rendered.length - 1; while (last >= 0 && !Number(rendered[last][row.key])) last--; if (props.index !== last || props.x === undefined || props.y === undefined) return null; if (series.slice(0, index).some(other => Math.abs(Number(rendered[last]?.[other.key] || 0) - Number(rendered[last]?.[row.key])) / domain.max * 260 < 18)) return null; return <text x={Number(props.x) - 8} y={Number(props.y) - 8} textAnchor="end" fill={row.color} fontSize={10}>{row.name}</text>; }} />}</Line>;
        })}
        <Line type="monotone" dataKey="draw_total" name="Total" stroke="var(--ai-ink)" strokeWidth={2.5} strokeDasharray={type === 'bars' ? '4 3' : undefined} strokeOpacity={view.pinned ? .12 : 1} dot={visible.length === 1} activeDot={{ r: 5 }} isAnimationActive={!reduced && !previewRange} animationDuration={200} />
      </ComposedChart></ResponsiveContainer>}</div>
      <div ref={selection} className={s.dragSelection} hidden /><div ref={crosshair} className={s.hoverLine} hidden aria-hidden="true" /><div ref={hover} className={`${s.denseTooltip} ${s.chartTooltip}`} hidden />
      {!nonempty && <div className={s.emptyChart}><strong>No {metric === 'requests' ? 'crawler requests' : 'activity'} in this window.</strong><span>Try the full range or clear your filters.</span></div>}{active && <div className={s.keyboardTooltip}><ChartTooltip active payload={[{ payload: active }]} series={series} hourly={hourly} timezone={timezone} bucketEnd={bucketEnd(active)} onSeeAll={seeAll} /></div>}
    </div>
    {!hideTimeline && ((overview.length > 14 || range.from > full.from || range.to < full.to) ? <OverviewRange controls={timelineControls} full={full} range={range} minimum={minimum} step={bucket} timezone={timezone} onPreview={setPreviewRange} onCommit={next => { commit(next); setPreviewRange(null); }} /> : <div className={s.timelineStandalone}>{timelineControls}</div>)}
    <div className={s.chartFooter}><p className={s.lowData}>{nonempty > 0 && nonempty < 3 ? `Only ${nonempty} ${granularity}${nonempty === 1 ? '' : 's'} of activity so far. Showing the ${granularity}s with data. Trends appear after about a week.` : 'Drag to pan · Shift+drag to zoom · Ctrl/⌘+wheel to zoom · Shift+arrows to inspect'}</p></div>
    {view.timezone === 'local' && <p className={s.lowData}>Local days group available UTC hour buckets by their start time. Hour boundaries remain UTC; partial hours cannot be split.</p>}
    {view.smallMultiples && <div className={s.smallMultiples}>{series.filter(row => row.id !== '__other').slice(0, 9).map(row => <button type="button" key={row.id} aria-pressed={view.pinned === row.id} onClick={() => update({ pinned: view.pinned === row.id ? null : row.id })}><span>{row.name}</span><ResponsiveContainer width="100%" height={100}><AreaChart data={visible} syncId="ai-small-multiples" accessibilityLayer={false}><XAxis dataKey="date" hide /><YAxis domain={[0, 'auto']} hide /><Area type="monotone" dataKey={row.key} stroke={row.color} fill={row.color} fillOpacity={.15} isAnimationActive={false} /></AreaChart></ResponsiveContainer></button>)}</div>}
    <span className={s.srOnly} role="status" aria-live="polite">{announcement}{active ? ` ${bucketLabel(active.date, hourly, timezone)}, total ${active.total}.` : ''}</span>
    <div className={s.srOnly}>{visible.length>200&&<nav aria-label="Chart data pages"><button type="button" disabled={tablePage===0} onClick={()=>setTablePage(page=>page-1)}>Previous 200 buckets</button><span>Page {tablePage+1} of {Math.ceil(visible.length/200)}</span><button type="button" disabled={(tablePage+1)*200>=visible.length} onClick={()=>setTablePage(page=>page+1)}>Next 200 buckets</button></nav>}<table><caption>{summary}. {granularity} buckets in {timezone}</caption><thead><tr><th>Date</th><th>Total</th>{series.map(row => <th key={row.id}>{row.name}</th>)}</tr></thead><tbody>{visible.slice(tablePage*200,(tablePage+1)*200).map(point => <tr key={point.date}><th>{bucketLabel(point.date, hourly, timezone)}</th><td>{point.total}</td>{series.map(row => <td key={row.id}>{Number(point[row.key]) || 0}</td>)}</tr>)}</tbody></table></div>
  </div>;
}
