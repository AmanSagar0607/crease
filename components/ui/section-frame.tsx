import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function SectionFrame({ children, className, dark = false }: { children: ReactNode; className?: string; dark?: boolean }) {
  return <div className="mx-auto w-full max-w-[1080px] px-6 lg:px-8"><div className={cn('border-x border-t', dark ? 'border-ink-border' : 'border-cream-muted', className)}>{children}</div></div>;
}
