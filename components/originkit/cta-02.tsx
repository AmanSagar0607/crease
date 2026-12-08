import type { ReactNode } from 'react';
import { SectionCta } from './ui/cta-02/section-cta';

export default function Cta02({ children, badge, countdown }: { children: ReactNode; badge: string; countdown: ReactNode }) {
  return <SectionCta badge={badge} countdown={countdown}>{children}</SectionCta>;
}
