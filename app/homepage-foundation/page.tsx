import { GridSpacer } from '@/components/ui/grid-spacer';
import { SectionFrame } from '@/components/ui/section-frame';
import { SectionHeader } from '@/components/ui/section-header';
import ThemeToggle from '@/app/theme-toggle';

export default function HomepageFoundation() {
  return <main className="min-h-screen bg-cream py-12 font-sans text-charcoal"><div className="mx-auto flex w-full max-w-[1080px] justify-end px-6 pb-6 lg:px-8"><ThemeToggle /></div><GridSpacer /><SectionFrame><SectionHeader eyebrow="Simple web analytics" title="Understand the traffic behind your work." lead="See where visitors come from and what they do, with a tracker you can inspect and control." /></SectionFrame><GridSpacer /><div className="mx-auto w-full max-w-[1080px] px-6 lg:px-8"><div className="border-t border-cream-muted" /></div></main>;
}
