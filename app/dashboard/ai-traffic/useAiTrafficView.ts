'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canonicalSeriesKey, migrateSeriesPreferences, registryVersion, prefsVersion, type StyleContext } from './series-theme';
import { DEFAULT_VIEW, parseView, shapeTraffic, writeView, type Explorer, type ViewState } from './data';

export default function useAiTrafficView(explorer: Explorer | null, start: string, end: string, preferences?: StyleContext) {
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);
  // CSS resolves light-dark before paint, including portaled filters. No delayed recoloring effect.
  const mode='auto' as const;
  const current=useRef(view);
  useEffect(() => { const read = () => {const next=parseView(new URLSearchParams(window.location.search));next.pinned=next.pinned?canonicalSeriesKey(next.pinned,next.grouping==='sources'?'bot':next.grouping):null;current.current=next;setView(next);}; read(); window.addEventListener('popstate', read); window.addEventListener('zappa-ai-view', read); return () => { window.removeEventListener('popstate', read); window.removeEventListener('zappa-ai-view', read); }; }, []);
  const update = useCallback((changes: Partial<ViewState>) => { const next = { ...current.current, ...changes, ...(changes.selected !== undefined && changes.excluded === undefined ? {excluded:[]} : {}) };if(JSON.stringify(next)===JSON.stringify(current.current))return;current.current=next; const url = new URL(window.location.href); url.search = writeView(url.searchParams, next).toString(); window.history.pushState(null, '', url);setView(next); }, []);
  const cleanPreferences=useMemo(()=>migrateSeriesPreferences(preferences),[preferences,preferences?.prefsVersion,preferences?.registryVersion]);
  const shaped = useMemo(() => explorer ? shapeTraffic(explorer, view, start, end,{...cleanPreferences,mode}) : null, [explorer, view, start, end, mode, cleanPreferences, registryVersion, prefsVersion, preferences?.prefsVersion, preferences?.registryVersion]);
  return { view, update, shaped };
}
