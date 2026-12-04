'use client';

import type { ComponentProps, ReactNode } from 'react';
import { cn } from 'cn';
import s from './table.module.css';

// Shared application table adapted from the installed ReUI c-table-10 pattern.
export type TableProps = ComponentProps<'table'> & { containerClassName?: string };

export function Table({ className, containerClassName, children, ...props }: TableProps) {
  return <div data-slot="table-container" data-pattern="c-table-10" className={cn(s.container, containerClassName)} tabIndex={0} role="region" aria-label={props['aria-label'] ? `${props['aria-label']} table` : 'Scrollable data table'}>
    <table data-slot="table" className={cn(s.table, className)} {...props}>{children}</table>
  </div>;
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn(s.header, className)} {...props} />;
}
export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={cn(s.body, className)} {...props} />;
}
export function TableFooter({ className, ...props }: ComponentProps<'tfoot'>) {
  return <tfoot data-slot="table-footer" className={cn(s.footer, className)} {...props} />;
}
export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={cn(s.row, className)} {...props} />;
}
export function TableHead({ className, scope = 'col', ...props }: ComponentProps<'th'>) {
  return <th data-slot="table-head" scope={scope} className={cn(s.head, className)} {...props} />;
}
export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={cn(s.cell, className)} {...props} />;
}
export function TableCaption({ className, ...props }: ComponentProps<'caption'>) {
  return <caption data-slot="table-caption" className={cn(s.caption, className)} {...props} />;
}
export function TableEmpty({ children, className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="table-empty" role="status" className={cn(s.empty, className)} {...props}>{children}</div>;
}
export function TableEmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return <TableRow><TableCell colSpan={colSpan}><TableEmpty>{children}</TableEmpty></TableCell></TableRow>;
}
