import { Reveal } from '@/components/ui/reveal';
import Link from 'next/link';
import h from '../home.module.css';

export default function FinalCTA() {
  return (
    <section className={`${h.band} ${h.close}`}>
      <Reveal><h2>Ready to see your own traffic?</h2><p>Free during early access. No credit card.</p></Reveal>
      <Reveal i={1}><div className={h.actions}><Link className={h.primary} href="/sign-up">Start free ↗</Link><Link className={h.secondary} href="/v0-preview">Open the full demo ↗</Link></div></Reveal>
      <Reveal i={2}><ul className={h.closingFacts} aria-label="Why start with Zappa">
        <li>Open source</li><li>Cookie-free</li><li>Free to start</li>
      </ul></Reveal>
    </section>
  );
}
