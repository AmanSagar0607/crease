import type { ComponentProps, ReactNode } from 'react';
import { cn } from 'cn';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import h from './home-dashboard.module.css';
import o from './overview-v1.module.css';
import d from './dashboard.module.css';
import chart from './traffic-chart.module.css';
import ai from './ai-traffic/ai-traffic.module.css';
import s from './loading-ui.module.css';

export function PageContentSkeleton({ children, className, contentClassName, label = 'Loading content', decorative = false }: { children: ReactNode; className?: string; contentClassName?: string; label?: string; decorative?: boolean }) {
  return <div className={cn(s.loading, className)} data-slot="loading-boundary" role={decorative ? undefined : "status"} aria-busy={decorative ? undefined : true}>{!decorative && <span className="sr-only">{label}</span>}<div className={contentClassName} aria-hidden="true" inert>{children}</div></div>;
}

function ChartPlaceholder() {
  return <svg className={s.chartShape} viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true"><path className={s.chartArea} d="M0 143 C45 143 55 113 100 113 S160 136 200 110 S260 108 300 79 S370 97 410 62 S470 78 510 47 S565 59 600 28 V180 H0Z" /><path className={s.chartLine} d="M0 143 C45 143 55 113 100 113 S160 136 200 110 S260 108 300 79 S370 97 410 62 S470 78 510 47 S565 59 600 28" /></svg>;
}

export function ChartSkeleton({ compact = false, fill = false, className, decorative = false }: { compact?: boolean; fill?: boolean; className?: string; decorative?: boolean }) {
  return <PageContentSkeleton label="Loading chart" decorative={decorative} className={cn(fill && s.fill, className)}>{!compact && !fill && <div className={chart.legend}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div>}<div className={cn(fill ? s.fillPlot : compact ? h.projectArea : chart.plot, s.chartPlot)}>{compact && <div className={h.projectMetric}><Skeleton className={s.value} /><Skeleton className={s.shortLabel} /></div>}<ChartPlaceholder /></div></PageContentSkeleton>;
}

export function ListSkeleton({ rows = 5, label = 'Loading list', className, decorative = false }: { rows?: number; label?: string; className?: string; decorative?: boolean }) {
  return <PageContentSkeleton label={label} decorative={decorative} className={className}>{Array.from({ length: rows }, (_, index) => <div className={s.listRow} key={index}><div><Skeleton className={s.label} /><Skeleton className={s.line} /></div><Skeleton className={s.shortLabel} /></div>)}</PageContentSkeleton>;
}

export function StatCardSkeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(o.kpi, s.statCard, className)} aria-hidden="true" {...props}><Skeleton className={s.label} /><Skeleton className={s.value} /><Skeleton className={s.line} /><Skeleton className={s.shortLabel} /></div>;
}

export function ProjectCardSkeleton() {
  return <PageContentSkeleton label="Loading website" className={cn(h.card, s.projectCard)}><div className={h.cardHead}><Skeleton className={h.skeletonIcon} /><div className={h.skeletonIdentity}><Skeleton className={h.skeletonName} /><Skeleton className={h.skeletonDomain} /></div></div><div className={h.trafficChart}><div className={h.trafficHead}><Skeleton className={s.label} /></div><ChartSkeleton compact decorative /><div className={h.chartTotal}><Skeleton className={s.line} /></div></div><div className={h.cardFoot}><Skeleton className={h.skeletonStatus} /><Skeleton className={h.skeletonRetention} /></div></PageContentSkeleton>;
}

export function TableSkeleton({ columns = 4, rows = 5, label = 'Loading table', className, decorative = false }: { columns?: number; rows?: number; label?: string; className?: string; decorative?: boolean }) {
  return <PageContentSkeleton label={label} decorative={decorative} className={className}><Table><TableHeader><TableRow>{Array.from({ length: columns }, (_, index) => <TableHead key={index}><Skeleton className={s.label} /></TableHead>)}</TableRow></TableHeader><TableBody>{Array.from({ length: rows }, (_, row) => <TableRow key={row}>{Array.from({ length: columns }, (_, column) => <TableCell key={column}><Skeleton className={column ? s.line : s.label} /></TableCell>)}</TableRow>)}</TableBody></Table></PageContentSkeleton>;
}

export function DashboardSkeleton({ conversion = false }: { conversion?: boolean }) {
  return <PageContentSkeleton label="Loading dashboard" contentClassName={o.overview}><div className={cn(o.kpis, conversion && o.kpisWithConversion)}>{Array.from({ length: conversion ? 4 : 3 }, (_, index) => <StatCardSkeleton key={index} />)}</div><div className={o.audience}><div className={cn(d.breakdownGrid, d.overviewAudience, s.audience)}>{[0, 1].map(index => <div className={d.breakdownCard} key={index}><Skeleton className={s.label} /><div className={s.audiencePlot}>{[78, 62, 48, 35].map(width => <div className={s.barRow} key={width}><Skeleton className={s.shortLabel} /><Skeleton style={{ width: `${width}%`, height: 8 }} /></div>)}</div></div>)}</div></div><section className={o.chart}><div className={o.sectionHead}><div><Skeleton className={s.shortLabel} /><Skeleton className={s.heading} /><Skeleton className={s.line} /></div></div><ChartSkeleton decorative /></section>{[4, 5].map(columns => <section key={columns} className={o.panel}><Skeleton className={s.heading} /><TableSkeleton columns={columns} decorative /></section>)}</PageContentSkeleton>;
}

export function AiTrafficSkeleton() {
  return <PageContentSkeleton label="Loading AI traffic"><div className={ai.body}><div className={ai.chartTile}><div className={ai.metricLine}><Skeleton className={s.value} /><Skeleton className={s.label} /></div><Skeleton className={s.line} /><div className={ai.chartCaption}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div><div className={ai.chart}><ChartSkeleton fill decorative /></div><div className={ai.timelineControls}><Skeleton className={s.timelineControls} /></div><div className={s.window}><ChartPlaceholder /></div></div><div className={ai.rankingPanel}><div className={ai.rankingHead}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div><ListSkeleton rows={5} decorative /></div></div></PageContentSkeleton>;
}


export function FormSkeleton() {
  return <PageContentSkeleton label="Loading settings" contentClassName={s.form}><Skeleton className={s.heading} />{[0, 1, 2].map(index => <div className={s.field} key={index}><Skeleton className={s.shortLabel} /><Skeleton className={s.input} /></div>)}<Skeleton className={s.button} /></PageContentSkeleton>;
}

/** Match the destination before project metadata or report data has arrived. */
export function ReportSkeleton({ section = 'overview' }: { section?: string }) {
  if (section === 'pending') return <PageContentSkeleton label="Loading page"><Skeleton className={s.heading} /><Skeleton className={s.line} /></PageContentSkeleton>;
  if (['installation', 'settings', 'apis', 'integrations', 'create'].includes(section)) return <FormSkeleton />;
  if (section === 'live') return <ListSkeleton rows={5} label="Loading live activity" />;
  if (section === 'funnels') return <PageContentSkeleton label="Loading funnel" contentClassName={s.funnel}><Skeleton className={s.heading} />{[100, 76, 52].map(width => <div className={s.funnelStep} key={width}><Skeleton className={s.shortLabel} /><Skeleton style={{width: `${width}%`, height: 44}} /></div>)}</PageContentSkeleton>;
  if (section === 'ai-traffic') return <AiTrafficSkeleton />;
  if (section === 'overview' || !section) return <DashboardSkeleton />;
  return <PageContentSkeleton label={`Loading ${section}`}><Skeleton className={s.heading} /><TableSkeleton columns={section === 'api-keys' ? 6 : 4} rows={5} decorative /></PageContentSkeleton>;
}

export function WorkspaceReportSkeleton({ section }: { section: string }) {
  return <div className={s.workspace}><ReportSkeleton section={section} /></div>;
}
