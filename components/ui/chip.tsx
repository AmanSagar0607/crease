import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Chip({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('inline-flex items-center rounded-full bg-coral/8 px-3 py-2 text-xs font-medium text-coral-text', className)} {...props} />;
}
