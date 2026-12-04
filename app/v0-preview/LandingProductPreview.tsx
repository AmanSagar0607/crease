'use client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell, TableEmptyRow } from '@/components/ui/table';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

const TrafficChart = dynamic(() => import('../dashboard/TrafficChart'), { ssr: false });
import { createSampleReport } from './sample-report';
import h from '../home.module.css';

const report = createSampleReport();
const tabs = [
  { id: 'overview', label: 'Overview', description: 'See visitors, sessions, page views, and conversions at a glance.' },
  { id: 'acquisition', label: 'Acquisition', description: 'See where visitors find you.' },
  { id: 'campaigns', label: 'Campaigns', description: 'Explore observed campaign traffic.' },
  { id: 'pages', label: 'Landing pages', description: 'See the first pages people visit.' },
  { id: 'events', label: 'Events', description: 'Review the latest activity.' },
] as const;
type Tab = typeof tabs[number]['id'];

export default function LandingProductPreview() {
  const [active, setActive] = useState<Tab>('overview');
  const [search, setSearch] = useState('');
  const acquisition = report.acquisition.filter(row => row.source.toLowerCase().includes(search.toLowerCase()));
  const [chartVisible, setChartVisible] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = chartRef.current;
    if (!element || chartVisible) return;
    if (!('IntersectionObserver' in window)) { setChartVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setChartVisible(true); observer.disconnect(); }
    }, { rootMargin: '300px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, chartVisible]);
  const onKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = tabs.findIndex((tab) => tab.id === active);
    const next = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? (current + 1) % tabs.length : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? (current + tabs.length - 1) % tabs.length : -1;
    if (next < 0) return;
    event.preventDefault();
    setActive(tabs[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return (
    <div className={h.previewBlock}>
      <div className={h.previewTabs} role="tablist" aria-label="Sample dashboard sections" onKeyDown={onKeys}>
        {tabs.map((tab) => <button key={tab.id} id={`sample-tab-${tab.id}`} type="button" role="tab" aria-selected={active === tab.id} aria-controls="sample-panel" tabIndex={active === tab.id ? 0 : -1} onClick={() => setActive(tab.id)}><strong>{tab.label}</strong><span>{tab.description}</span></button>)}
      </div>
      <div className={h.previewStage}>
        <div className={h.previewWindow}>
          <div className={h.previewChrome}><span aria-hidden="true">● ● ●</span><span>sample-site.example / {active}</span><span>Sample data</span></div>
          <div id="sample-panel" className={h.previewContent} role="tabpanel" aria-labelledby={`sample-tab-${active}`} tabIndex={0} key={active}>
            {active === 'overview' && <><div className={h.previewMetrics}>{[['Unique visitors', '1,284'], ['Sessions', '1,742'], ['Page views', '3,906'], ['Conversion rate', '4.9%']].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><p>Converted visitors: <strong>63</strong></p><h3>Visitors &amp; sessions</h3><p>Daily activity compared with the preceding period.</p><div ref={chartRef}>{chartVisible ? <TrafficChart data={report.series} /> : <div className={h.previewChartPlaceholder}>Sample traffic over seven days: 1,284 visitors and 1,742 sessions.</div>}</div><p>AI traffic: 0 visitors · 0 sessions · 0 page views</p><p>Revenue: Not active yet</p></>}
            {active === 'acquisition' && <><h3>Where visitors find you</h3><label className={h.previewSearch}>Search sources<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Source, medium or campaign" /></label><Table><TableHeader><TableRow><TableHead>Source</TableHead><TableHead>Visitors</TableHead><TableHead>Sessions</TableHead></TableRow></TableHeader><TableBody>{acquisition.length ? acquisition.map((row) => <TableRow key={row.source}><TableCell>{row.source}</TableCell><TableCell>{row.visitors}</TableCell><TableCell>{row.sessions}</TableCell></TableRow>) : <TableEmptyRow colSpan={3}>No acquisition sources match this search.</TableEmptyRow>}</TableBody></Table></>}
            {active === 'campaigns' && <><h3>Campaign performance</h3><Table><TableHeader><TableRow><TableHead>Campaign</TableHead><TableHead>Source</TableHead><TableHead>Visitors</TableHead></TableRow></TableHeader><TableBody>{report.campaigns.map((row) => <TableRow key={row.campaign}><TableCell>{row.campaign}</TableCell><TableCell>{row.source}</TableCell><TableCell>{row.visitors}</TableCell></TableRow>)}</TableBody></Table></>}
            {active === 'pages' && <><h3>First pages visited</h3><Table><TableHeader><TableRow><TableHead>Page</TableHead><TableHead>Visitors</TableHead><TableHead>Sessions</TableHead></TableRow></TableHeader><TableBody>{report.landing_pages.map((row) => <TableRow key={row.path}><TableCell>{row.path}</TableCell><TableCell>{row.visitors}</TableCell><TableCell>{row.sessions}</TableCell></TableRow>)}</TableBody></Table></>}
            {active === 'events' && <><h3>Latest events</h3><Table><TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Page</TableHead><TableHead>Time</TableHead></TableRow></TableHeader><TableBody>{report.recent_activity.map((row, index) => <TableRow key={`${row.name}-${index}`}><TableCell>{row.name}</TableCell><TableCell>{row.path}</TableCell><TableCell>{row.occurred_at.slice(0, 16).replace('T', ' ')} UTC</TableCell></TableRow>)}</TableBody></Table></>}
          </div>
        </div>
      </div>
      <div className={h.previewFooter}><p>Illustrative sample data only. No customer analytics are shown.</p><Link href="/v0-preview">Open dashboard preview ↗</Link></div>
    </div>
  );
}
