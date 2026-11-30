import h from '../home.module.css';

const repo = 'https://github.com/AmanSagar0607/Zappa';

export default function DataFeatures() {
  return (
    <section id="notes" className={h.band}>
      <h2>Your site. Your data.</h2>
      <div className={h.values}>
        <article><h3>Control retention</h3><p>Choose a 1–90 day retention window. Delete a project and its data at any time.</p><div className={h.retentionVisual} aria-label="Retention can be set from 1 to 90 days"><span>1 day</span><span>90 days</span></div></article>
        <article><h3>Cookie-free tracking</h3><p>The tracker uses no cookies or fingerprinting. It supports a consent event you control.</p></article>
        <article><h3>Read the source</h3><p>Inspect and self-host the Apache-2.0 core.</p><a href={repo}>View on GitHub ↗</a></article>
      </div>
    </section>
  );
}
