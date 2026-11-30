import Link from 'next/link';
import h from '../home.module.css';

export default function PricingTeaser() {
  return (
    <section id="pricing" className={`${h.band} ${h.price}`}>
      <span aria-hidden="true">$0</span>
      <div><h2>Free during early access.</h2><p>Unlimited hosted projects. No credit card required.</p><Link href="/pricing">See pricing details ↗</Link></div>
    </section>
  );
}
