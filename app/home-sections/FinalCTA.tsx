import Link from 'next/link';
import h from '../home.module.css';

export default function FinalCTA() {
  return (
    <section className={`${h.band} ${h.close}`}>
      <h2>Ready to see your own traffic?</h2>
      <div className={h.actions}><Link className={h.primary} href="/sign-up">Start free ↗</Link><Link href="/v0-preview">Open the full demo ↗</Link></div>
      <p>Free during early access. No credit card.</p>
    </section>
  );
}
