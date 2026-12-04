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

export function PageContentSkeleton({ children, className, contentClassName, label = 'Loading content' }: { children: ReactNode; className?: string; contentClassName?: string; label?: string }) {
  return <div className={cn(s.loading, className)} data-slot="loading-boundary" role="status" aria-busy="true"><span className="sr-only">{label}</span><div className={contentClassName} aria-hidden="true" inert>{children}</div></div>;
}

export function ChartSkeleton({ compact = false, fill = false, className }: { compact?: boolean; fill?: boolean; className?: string }) {
  return <PageContentSkeleton label="Loading chart" className={cn(fill && s.fill, className)}>{!compact && !fill && <div className={chart.legend}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div>}<div className={cn(fill ? s.fillPlot : compact ? h.projectArea : chart.plot, s.chartPlot)}>{compact && <div className={h.projectMetric}><Skeleton className={s.value} /><Skeleton className={s.shortLabel} /></div>}<Skeleton className={s.chartInk} /></div></PageContentSkeleton>;
}

export function ListSkeleton({ rows = 5, label = 'Loading list', className }: { rows?: number; label?: string; className?: string }) {
  return <PageContentSkeleton label={label} className={className}>{Array.from({ length: rows }, (_, index) => <div className={s.listRow} key={index}><div><Skeleton className={s.label} /><Skeleton className={s.line} /></div><Skeleton className={s.shortLabel} /></div>)}</PageContentSkeleton>;
}

export function StatCardSkeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(o.kpi, className)} aria-hidden="true" {...props}><Skeleton className={s.label} /><Skeleton className={s.value} /><Skeleton className={s.line} /><Skeleton className={s.shortLabel} /></div>;
}

export function ProjectCardSkeleton() {
  return <PageContentSkeleton label="Loading website" className={h.card}><div className={h.cardHead}><Skeleton className={h.skeletonIcon} /><div className={h.skeletonIdentity}><Skeleton className={h.skeletonName} /><Skeleton className={h.skeletonDomain} /></div></div><div className={h.trafficChart}><div className={h.trafficHead}><Skeleton className={s.label} /></div><ChartSkeleton compact /><div className={h.chartTotal}><Skeleton className={s.line} /></div></div><div className={h.cardFoot}><Skeleton className={h.skeletonStatus} /><Skeleton className={h.skeletonRetention} /></div></PageContentSkeleton>;
}

export function TableSkeleton({ columns = 4, rows = 5, label = 'Loading table', className }: { columns?: number; rows?: number; label?: string; className?: string }) {
  return <PageContentSkeleton label={label} className={className}><Table><TableHeader><TableRow>{Array.from({ length: columns }, (_, index) => <TableHead key={index}><Skeleton className={s.label} /></TableHead>)}</TableRow></TableHeader><TableBody>{Array.from({ length: rows }, (_, row) => <TableRow key={row}>{Array.from({ length: columns }, (_, column) => <TableCell key={column}><Skeleton className={column ? s.line : s.label} /></TableCell>)}</TableRow>)}</TableBody></Table></PageContentSkeleton>;
}

export function DashboardSkeleton({ conversion = false }: { conversion?: boolean }) {
  return <PageContentSkeleton label="Loading dashboard" contentClassName={o.overview}><div className={cn(o.kpis, conversion && o.kpisWithConversion)}>{Array.from({ length: conversion ? 4 : 3 }, (_, index) => <StatCardSkeleton key={index} />)}</div><div className={o.audience}><div className={cn(d.breakdownGrid, d.overviewAudience, s.audience)}>{[0, 1].map(index => <div className={d.breakdownCard} key={index}><Skeleton className={s.label} /><div className={s.audiencePlot}><Skeleton className={s.chartInk} /></div></div>)}</div></div><section className={o.chart}><div className={o.sectionHead}><div><Skeleton className={s.shortLabel} /><Skeleton className={s.heading} /><Skeleton className={s.line} /></div></div><ChartSkeleton /></section>{[4, 5].map(columns => <section key={columns} className={o.panel}><Skeleton className={s.heading} /><TableSkeleton columns={columns} /></section>)}</PageContentSkeleton>;
}

export function AiTrafficSkeleton() {
  return <PageContentSkeleton label="Loading AI traffic"><div className={ai.body}><div className={ai.chartTile}><div className={ai.metricLine}><Skeleton className={s.value} /><Skeleton className={s.label} /></div><Skeleton className={s.line} /><div className={ai.chartControls}>{Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className={s.control} />)}</div><div className={ai.chartCaption}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div><div className={ai.chart}><ChartSkeleton fill /></div><div className={s.window}><Skeleton className={s.chartInk} /></div></div><div className={ai.rankingPanel}><div className={ai.rankingHead}><Skeleton className={s.label} /><Skeleton className={s.shortLabel} /></div><ListSkeleton rows={5} /></div></div></PageContentSkeleton>;
}
