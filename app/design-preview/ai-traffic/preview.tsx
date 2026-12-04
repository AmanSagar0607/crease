'use client';
import { useEffect, useMemo, useState } from 'react';
import { useTheme } from '../../theme-provider';
import AiTrafficCard from '../../dashboard/ai-traffic/AiTrafficCard';
import { chartFixture, type Fixture } from './fixtures';
import dashboard from '../../dashboard/dashboard.module.css';

export default function AiTrafficPreview() {
  const [fixture, setFixture] = useState<Fixture>('sparse'), [width, setWidth] = useState('1280');
  const [override, setOverride] = useState(false), [preset, setPreset] = useState(false);
  const { theme, setTheme } = useTheme(), { report, start, end } = useMemo(() => chartFixture(fixture), [fixture]);
  useEffect(() => { const timer = setTimeout(() => (window as Window & { __ZappaAnalytics?: { optOut: () => void } }).__ZappaAnalytics?.optOut(), 0); return () => clearTimeout(timer); }, []);
  return <main className={dashboard.dashboard} style={{ minHeight: '100vh', width: '100%', display: 'block', padding: '12px', background: 'var(--background)' }}>
    <div style={{ width: '100%', maxWidth: Number(width), margin: '0 auto' }}>
      <p style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Design preview · Sample data only · No key actions. Sparse fixture reproduces the observed daily totals; hourly times are sample values.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <label>Fixture <select aria-label="Preview fixture" value={fixture} onChange={event => { setFixture(event.target.value as Fixture); const url = new URL(window.location.href); ['from','to','view','ai_bucket','ai_pin'].forEach(key => url.searchParams.delete(key)); window.history.replaceState(null, '', url); window.dispatchEvent(new Event('zappa-ai-view')); }}><option value="sparse">37 requests · 2 days · 11 sources</option><option value="dense">90 days · 11 sources</option><option value="single">One source</option><option value="stress">100,000 hourly buckets</option></select></label>
        <label>Preview theme <select aria-label="Preview theme" value={theme} onChange={event => setTheme(event.target.value as 'light' | 'dark')}><option value="light">Light</option><option value="dark">Dark</option></select></label>
        <label>Width <select aria-label="Preview width" value={width} onChange={event => setWidth(event.target.value)}><option>375</option><option>768</option><option>1280</option></select></label>
        <label><input type="checkbox" checked={override} onChange={event => setOverride(event.target.checked)} />Test Claude override</label>
        <label><input type="checkbox" checked={preset} onChange={event => setPreset(event.target.checked)} />Test Claude preset</label>
      </div>
      <AiTrafficCard key={fixture} colorPreferences={{ tokenOverrides: override ? { 'claude-user': '#884422', anthropic: '#884422' } : undefined, preset: preset ? { 'claude-user': '#995533', anthropic: '#995533' } : undefined }} projectId="design-preview" allowKeyActions={false} report={report} start={start} end={end} model="first_touch" />
    </div>
  </main>;
}
