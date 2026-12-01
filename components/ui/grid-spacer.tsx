import { cn } from '@/lib/utils';

export function GridSpacer({ cols = 2, height = 100, dark = false, close = false }: { cols?: number; height?: number; dark?: boolean; close?: boolean }) {
  const columns = Math.max(1, Math.floor(cols));
  return <div className="mx-auto w-full max-w-[1080px] px-6 lg:px-8" aria-hidden="true"><div className={cn('flex border-x border-t', dark ? 'border-ink-border' : 'border-cream-muted', close && 'rounded-b-[24px] border-b overflow-hidden')} style={{ height }}>{Array.from({ length: columns }, (_, index) => <div key={index} className={cn('flex-1', index < columns - 1 && 'border-e border-inherit')} />)}</div></div>;
}
