'use client';

import { useEffect } from 'react';

export default function LoadingProbe() {
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('debugLoading')) return;
    let url = location.href;
    let started = 0;
    let firstShell: number | undefined;
    const frames = new Map<string, number>();
    let animation = 0;

    const summarize = () => console.info('[loading] navigation', {
      path: new URL(url).pathname,
      shellMs: firstShell,
      skeletonFrames: Object.fromEntries(frames),
    });
    const sample = (now: number) => {
      if (url !== location.href) {
        summarize();
        url = location.href;
        started = now;
        firstShell = undefined;
        frames.clear();
      }
      if (firstShell === undefined && document.querySelector('header, main')) {
        firstShell = Math.round(now - started);
      }
      const visible = new Set<string>();
      document.querySelectorAll('[data-slot="loading-boundary"], [data-slot="spinner"], .dashboard-route-loading').forEach(node => {
        if (!node.getClientRects().length || getComputedStyle(node).visibility === 'hidden') return;
        const boundary = node.closest('[data-slot="loading-boundary"]');
        visible.add(boundary?.querySelector('.sr-only')?.textContent || node.getAttribute('data-slot') || 'route fallback');
      });
      for (const name of visible) frames.set(name, (frames.get(name) ?? 0) + 1);
      animation = requestAnimationFrame(sample);
    };
    const resources = new PerformanceObserver(list => {
      for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
        const resource = new URL(entry.name, location.href);
        console.info('[loading] request', {
          path: resource.pathname,
          durationMs: Math.round(entry.duration),
          cache: resource.origin !== location.origin ? 'unknown' :
            entry.transferSize === 0 && entry.decodedBodySize > 0
              ? 'browser cache' : entry.transferSize > 0 ? 'network' : 'unknown',
        });
      }
    });
    resources.observe({ type: 'resource', buffered: true });
    animation = requestAnimationFrame(sample);
    window.addEventListener('pagehide', summarize);
    return () => {
      cancelAnimationFrame(animation);
      resources.disconnect();
      window.removeEventListener('pagehide', summarize);
    };
  }, []);
  return null;
}
