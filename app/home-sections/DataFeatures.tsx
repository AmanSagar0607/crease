import { Reveal } from '@/components/ui/reveal';
import { Code2, Database, ShieldCheck } from 'lucide-react';
import h from '../home.module.css';

const repo = 'https://github.com/AmanSagar0607/Zappa';

// Card layout adapted from shadcn/ui dashboard-01 section cards.
export default function DataFeatures() {
  return (
    <section id="notes" className={`${h.band} ${h.dataSection}`}>
      <p className={h.dataEyebrow}>Built for ownership</p>
      <h2>Your site. Your data.</h2>
      <p className={h.dataIntro}>Understand your audience while keeping control of what you collect and how long it stays.</p>
      <div className={h.dataCards}>
        <Reveal y={8}><article className={h.dataCard}>
          <div className={h.dataCardTop}><Database aria-hidden="true" /><span>Retention</span></div>
          <h3>1–90 days</h3>
          <p>Choose how long to keep your data. Delete a project and its data at any time.</p>
          <div className={h.dataRange} aria-label="Retention can be set from 1 to 90 days"><span>1 day</span><span>90 days</span></div>
        </article></Reveal>
        <Reveal y={8} i={1}><article className={h.dataCard}>
          <div className={h.dataCardTop}><ShieldCheck aria-hidden="true" /><span>Privacy</span></div>
          <h3>Cookie-free</h3>
          <p>The tracker uses no cookies or fingerprinting. It supports a consent event you control.</p>
          <div className={h.dataMock}><code>window.addEventListener('Zappa:consent', …)</code></div><a href="/docs">Read the documentation <span aria-hidden="true">↗</span></a>
        </article></Reveal>
        <Reveal y={8} i={2}><article className={h.dataCard}>
          <div className={h.dataCardTop}><Code2 aria-hidden="true" /><span>Open source</span></div>
          <h3>Apache-2.0</h3>
          <p>Inspect the source and self-host the core on your own infrastructure.</p>
          <div className={h.dataMock}><strong>Zappa / Zappa</strong><span>Apache-2.0</span></div><a href={repo}>View on GitHub <span aria-hidden="true">↗</span></a>
        </article></Reveal>
      </div>
    </section>
  );
}
