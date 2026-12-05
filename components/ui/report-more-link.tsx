import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import s from './report-more-link.module.css';

export function ReportMoreLink({ children, className, ...props }: ComponentProps<'a'>) {
  return <Button asChild variant="outline" size="sm" className={`${s.button} ${className ?? ''}`}>
    <a {...props}>{children}<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" className={s.icon}>
      <rect x="2" y="2" width="16" height="16" rx="3" fill="currentColor" />
      <path d="M6 10h8m-3-3 3 3-3 3" fill="none" stroke="var(--card)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg></a>
  </Button>;
}
