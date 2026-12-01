import Link from 'next/link';
import { Reveal } from '@/components/ui/reveal';
import h from '../home.module.css';

export default function PricingTeaser() {
  return (
    <section id="pricing" className={`${h.band} ${h.price}`}>
      <Reveal y={8}><div className={h.priceVisual}><div className={h.priceGlow} aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</div><span className={h.priceValue} aria-hidden="true">$0</span></div></Reveal>
      <div><h2>Free during early access.</h2><p>Unlimited hosted projects. No credit card required.</p><ul className={h.priceFacts}><li>Unlimited projects</li><li>No credit card</li><li>1–90 day retention</li><li>Open source</li><li>Cookie-free</li></ul><Link href="/pricing">See pricing details ↗</Link></div>
    </section>
  );
}
