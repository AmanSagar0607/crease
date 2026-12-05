'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canonicalSeriesKey, migrateSeriesPreferences, registryVersion, prefsVersion, type StyleContext } from './series-theme';
import { DEFAULT_VIEW, parseView, shapeTraffic, writeView, type Explorer, type ViewState } from './data';
import { autoGranularity, clampWindow, DAY, fitWindow, type WindowRange } from './chart-model';

export default function useAiTrafficView(explorer: Explorer | null, start: string, end: string, preferences?: StyleContext, sharedRange?: WindowRange, onSharedRangeChange?: (range: WindowRange) => void) {
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);
  const [pixels, setPixels] = useState(720);
  // CSS resolves light-dark before paint, including portaled filters. No delayed recoloring effect.
  const mode='auto' as const;
  const current=useRef(view);
  useEffect(() => { const read = () => {const next=parseView(new URLSearchParams(window.location.search));next.pinned=next.pinned?canonicalSeriesKey(next.pinned,next.grouping==='sources'?'bot':next.grouping):null;current.current=next;setView(next);}; read(); window.addEventListener('popstate', read); window.addEventListener('zappa-ai-view', read); return () => { window.removeEventListener('popstate', read); window.removeEventListener('zappa-ai-view', read); }; }, []);
  const update = useCallback((changes: Partial<ViewState>) => {
    if (changes.from && changes.to && onSharedRangeChange) {
      onSharedRangeChange({ from: Date.parse(changes.from), to: Date.parse(changes.to) });
      return;
    }
    if (changes.windowMode === 'full' && changes.from === null && changes.to === null) {
      onSharedRangeChange?.({ from: Date.parse(start), to: Date.parse(end) + DAY });
    }
    const next = { ...current.current, ...changes, ...(changes.selected !== undefined && changes.excluded === undefined ? {excluded:[]} : {}) };
    if (JSON.stringify(next) === JSON.stringify(current.current)) return;
    current.current = next;
    const url = new URL(window.location.href);
    url.search = writeView(url.searchParams, next).toString();
    window.history.pushState(null, '', url);
    setView(next);
  }, [onSharedRangeChange, start, end]);
  const cleanPreferences=useMemo(()=>migrateSeriesPreferences(preferences),[preferences,preferences?.prefsVersion,preferences?.registryVersion]);
  const full = useMemo(() => ({ from: Date.parse(`${start}T00:00:00Z`), to: Date.parse(`${end}T00:00:00Z`) + DAY }), [start, end]);
  const scope = JSON.stringify([view.tab, view.category, view.grouping, view.selected, view.excluded, view.metric, view.verification, view.pinned, view.expandOther]);
  // Presentation gestures do not re-run source grouping or distinct-count work.
  const daily = useMemo(() => explorer ? shapeTraffic(explorer, {...view, granularity:'day', timezone:'UTC'}, start, end, {...cleanPreferences,mode}) : null, [explorer, scope, start, end, cleanPreferences, mode]);
  const fitted = useMemo(() => fitWindow(daily?.points ?? [], full), [daily, full]);
  const visibleWindow = useMemo(() => sharedRange ?? (view.from && view.to ? clampWindow({ from: Date.parse(view.from), to: Date.parse(view.to) }, full) : view.windowMode === 'full' ? full : fitted), [sharedRange, view.from, view.to, view.windowMode, full, fitted]);
  const granularity = view.granularity === 'auto' ? autoGranularity(visibleWindow.to - visibleWindow.from, pixels) : view.granularity;
  const shaped = useMemo(() => explorer ? shapeTraffic(explorer, view, start, end, {...cleanPreferences,mode}, visibleWindow, pixels) : null, [explorer, scope, start, end, granularity, view.timezone, cleanPreferences, mode]);
  return { view, update, shaped, full, fitted, window: visibleWindow, setPixels, daily };
}
