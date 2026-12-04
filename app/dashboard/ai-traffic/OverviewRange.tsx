'use client';
import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { Area, AreaChart, ResponsiveContainer, XAxis } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { overviewWindow, type WindowRange } from './chart-model';
import { bucketLabel } from './AiTrafficChart';
import type { PlotPoint } from './data';
import s from './ai-traffic.module.css';

type Props = { points: PlotPoint[]; full: WindowRange; range: WindowRange; minimum: number; step: number; timezone: string; onCommit: (range: WindowRange) => void };
type Drag = { kind: 'left' | 'right' | 'pan' | 'select'; pointerId: number; x: number; origin: number; start: WindowRange; next: WindowRange; moved: boolean };

export default function OverviewRange({ points, full, range, minimum, step, timezone, onCommit }: Props) {
  const track = useRef<HTMLDivElement>(null), windowRef = useRef<HTMLDivElement>(null), status = useRef<HTMLOutputElement>(null);
  const gesture = useRef<Drag | null>(null), frame = useRef(0);
  const data = useMemo(() => points.map(point => ({ timestamp: Date.parse(point.date), total: point.total })), [points]);
  const min = Math.min(minimum, full.to - full.from);
  const format = (value: number) => bucketLabel(new Date(value).toISOString(), true, timezone);
  const paint = (value: WindowRange) => {
    if (windowRef.current) {
      windowRef.current.style.left = `${(value.from - full.from) / (full.to - full.from) * 100}%`;
      windowRef.current.style.width = `${(value.to - value.from) / (full.to - full.from) * 100}%`;
    }
    if (status.current) status.current.textContent = `${format(value.from)} – ${format(value.to - 1)}`;
  };
  const at = (clientX: number) => {
    const rect = track.current!.getBoundingClientRect();
    return full.from + Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))) * (full.to - full.from);
  };
  const cancel = () => {
    const current = gesture.current; gesture.current = null; cancelAnimationFrame(frame.current);
    if (track.current) delete track.current.dataset.dragging;
    if (current && track.current?.hasPointerCapture(current.pointerId)) track.current.releasePointerCapture(current.pointerId);
    paint(range);
  };
  useEffect(() => { paint(range); }, [range, full, timezone]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || gesture.current) return;
    event.preventDefault();
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-overview-drag]');
    const kind = (target?.dataset.overviewDrag ?? 'select') as Drag['kind'];
    target?.focus();
    gesture.current = { kind, pointerId: event.pointerId, x: event.clientX, origin: at(event.clientX), start: range, next: range, moved: false };
    event.currentTarget.dataset.dragging = kind;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.moved && Math.abs(event.clientX - current.x) < 3) return;
    current.moved = true;
    current.next = overviewWindow(current.start, full, current.kind, current.origin, at(event.clientX), min);
    cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(() => paint(current.next));
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    gesture.current = null; cancelAnimationFrame(frame.current);
    delete event.currentTarget.dataset.dragging;
    if (current.moved) current.next = overviewWindow(current.start, full, current.kind, current.origin, at(event.clientX), min);
    else if (current.kind === 'select') {
      const center = at(event.clientX);
      current.next = overviewWindow(range, full, 'pan', (range.from + range.to) / 2, center, min);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    paint(current.next); onCommit(current.next);
  };
  return <div className={s.rangeOverview}>
    <div className={s.rangeHeader}><span>Activity overview</span><Badge variant="outline" asChild><output ref={status} className={s.rangeValue} aria-live="off">{format(range.from)} – {format(range.to - 1)}</output></Badge></div>
    <div ref={track} className={s.rangeTrack} aria-label="Full range overview. Drag handles to resize, drag selection to move, or drag the background to select a range." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={() => { if (gesture.current) cancel(); }} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); cancel(); }
    }}>
      <div className={s.rangePreview} aria-hidden="true"><ResponsiveContainer width="100%" height={48}><AreaChart data={data} margin={{ top: 6, right: 0, bottom: 4, left: 0 }} accessibilityLayer={false}><XAxis dataKey="timestamp" type="number" domain={[full.from, full.to]} hide allowDataOverflow /><Area dataKey="total" type="linear" stroke="var(--primary)" strokeWidth={1.5} fill="var(--primary)" fillOpacity={.22} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>
      <div ref={windowRef} data-overview-drag="pan" className={s.rangeWindow} tabIndex={0} role="group" aria-label={`Move visible window: ${format(range.from)} – ${format(range.to - 1)}. Use arrow keys, Home or End.`} onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const delta = event.key === 'Home' ? full.from - range.from : event.key === 'End' ? full.to - range.to : (event.key === 'ArrowRight' ? 1 : -1) * step;
        onCommit(overviewWindow(range, full, 'pan', range.from, range.from + delta, min));
      }}>
        {(['left','right'] as const).map(side => <span key={side} data-overview-drag={side} className={s.rangeHandle} role="slider" tabIndex={0} aria-label={`Visible window ${side === 'left' ? 'start' : 'end'}`} aria-valuemin={side === 'left' ? full.from : range.from + min} aria-valuemax={side === 'left' ? range.to - min : full.to} aria-valuenow={side === 'left' ? range.from : range.to} aria-valuetext={format(side === 'left' ? range.from : range.to - 1)} onKeyDown={event => {
          if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
          event.preventDefault(); event.stopPropagation();
          const value = side === 'left' ? range.from : range.to;
          const target = event.key === 'Home' ? side === 'left' ? full.from : range.from + min : event.key === 'End' ? side === 'left' ? range.to - min : full.to : value + (event.key === 'ArrowRight' ? 1 : -1) * step;
          onCommit(overviewWindow(range, full, side, value, target, min));
        }}><i aria-hidden="true" /></span>)}
      </div>
    </div>
    <div className={s.rangeCaption}><span>{bucketLabel(new Date(full.from).toISOString(), false, timezone)}</span><span>Drag edges to resize · Drag selection to move</span><span>{bucketLabel(new Date(full.to - 1).toISOString(), false, timezone)}</span></div>
  </div>;
}
