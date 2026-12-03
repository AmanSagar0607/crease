'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_VIEW, parseView, shapeTraffic, writeView, type Explorer, type ViewState } from './data';

export default function useAiTrafficView(explorer: Explorer | null, start: string, end: string) {
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);
  const current=useRef(view);
  useEffect(() => { const read = () => {const next=parseView(new URLSearchParams(window.location.search));current.current=next;setView(next);}; read(); window.addEventListener('popstate', read); window.addEventListener('zappa-ai-view', read); return () => { window.removeEventListener('popstate', read); window.removeEventListener('zappa-ai-view', read); }; }, []);
  const update = useCallback((changes: Partial<ViewState>) => { const next = { ...current.current, ...changes, ...(changes.selected !== undefined && changes.excluded === undefined ? {excluded:[]} : {}) };if(JSON.stringify(next)===JSON.stringify(current.current))return;current.current=next; const url = new URL(window.location.href); url.search = writeView(url.searchParams, next).toString(); window.history.pushState(null, '', url);setView(next); }, []);
  const shaped = useMemo(() => explorer ? shapeTraffic(explorer, view, start, end) : null, [explorer, view, start, end]);
  return { view, update, shaped };
}
