'use client';
import { useEffect, useRef, type ReactNode, type PointerEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { DAY, HOUR, overviewWindow, type WindowRange } from './chart-model';
import { bucketLabel } from './AiTrafficChart';
import s from './ai-traffic.module.css';

type Props = { controls: ReactNode; full: WindowRange; range: WindowRange; minimum: number; step: number; timezone: string; onPreview: (range: WindowRange | null) => void; onCommit: (range: WindowRange) => void };
type Drag = { kind: 'left' | 'right' | 'pan' | 'select'; pointerId: number; x: number; origin: number; start: WindowRange; next: WindowRange; moved: boolean };

export default function OverviewRange({ controls, full, range, minimum, step, timezone, onPreview, onCommit }: Props) {
  const track = useRef<HTMLDivElement>(null), windowRef = useRef<HTMLDivElement>(null), status = useRef<HTMLOutputElement>(null);
  const gesture = useRef<Drag | null>(null), frame = useRef(0);
  const min = Math.min(minimum, full.to - full.from);
  const duration = range.to - range.from;
  const unit = duration >= DAY ? 'd' : 'h';
  const format = (value: number) => bucketLabel(new Date(value).toISOString(), true, timezone);
  const paint = (value: WindowRange) => {
    const start = (value.from - full.from) / (full.to - full.from) * 100;
    const end = (value.to - full.from) / (full.to - full.from) * 100;
    track.current?.style.setProperty('--timeline-start', `${start}%`);
    track.current?.style.setProperty('--timeline-end', `${end}%`);
    if (windowRef.current) {
      windowRef.current.style.left = `${start}%`;
      windowRef.current.style.width = `${end - start}%`;
    }
    if (status.current) status.current.textContent = `${format(value.from)} – ${format(value.to - 1)}`;
  };
  const at = (clientX: number) => {
    const rect = track.current!.getBoundingClientRect();
    return full.from + Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))) * (full.to - full.from);
  };
  const cancel = () => {
    const current = gesture.current; gesture.current = null; cancelAnimationFrame(frame.current); frame.current = 0;
    if (track.current) delete track.current.dataset.dragging;
    if (current && track.current?.hasPointerCapture(current.pointerId)) track.current.releasePointerCapture(current.pointerId);
    paint(range);
    onPreview(null);
  };
  useEffect(() => {
    // Live preview rerenders the parent without changing the committed bounds.
    if (gesture.current) cancel();
    else paint(range);
  }, [range.from, range.to, full.from, full.to, timezone]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || gesture.current) return;
    event.preventDefault();
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-overview-drag]');
    const kind = (target?.dataset.overviewDrag ?? 'select') as Drag['kind'];
    target?.focus({ preventScroll: true });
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
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        paint(current.next);
        onPreview(current.next);
      });
    }
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    gesture.current = null; cancelAnimationFrame(frame.current); frame.current = 0;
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
    <div className={s.rangeHeader}>
      <span>Activity overview <span className={s.rangeDuration} aria-hidden="true">· <AnimatedCounter value={duration / (unit === 'd' ? DAY : HOUR)} decimals={1} />{unit}</span></span>
      {controls}
      <Badge variant="outline" asChild><output ref={status} className={s.rangeValue} aria-live="off">{format(range.from)} – {format(range.to - 1)}</output></Badge>
    </div>
    <div ref={track} className={s.rangeTrack} aria-label="Full range overview. Drag handles to resize, drag selection to move, or drag the background to select a range." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={() => { if (gesture.current) cancel(); }} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); cancel(); }
    }}>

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
    <div className={s.rangeCaption}><span>{bucketLabel(new Date(full.from).toISOString(), false, timezone)}</span><span>Drag to scroll</span><span>{bucketLabel(new Date(full.to - 1).toISOString(), false, timezone)}</span></div>
  </div>;
}
