import { cn } from '@/lib/utils';

export function SectionHeader({ eyebrow, title, lead, align = 'center', dark = false }: { eyebrow?: string; title: string; lead?: string; align?: 'center' | 'left'; dark?: boolean }) {
  return <header className={cn('flex flex-col gap-6 px-5 py-10 sm:px-8', align === 'center' ? 'items-center text-center' : 'items-start text-start')}><div className="flex flex-col gap-2">{eyebrow && <p className={cn('m-0 text-sm font-medium leading-5', dark ? 'text-coral' : 'text-coral-text')}>{eyebrow}</p>}<h2 className={cn('m-0 text-xl font-semibold leading-8 tracking-[-0.02em] sm:text-2xl', dark ? 'text-white' : 'text-charcoal')}>{title}</h2></div>{lead && <p className={cn('m-0 max-w-[800px] text-base leading-6', dark ? 'text-ink-muted' : 'text-charcoal-muted')}>{lead}</p>}</header>;
}
