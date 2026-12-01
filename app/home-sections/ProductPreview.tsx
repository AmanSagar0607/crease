import LandingProductPreview from '../v0-preview/LandingProductPreview';
import h from '../home.module.css';

export default function ProductPreview() {
  return (
    <section id="preview" className={`${h.band} ${h.previewSection}`}>
      <p className={h.label}>Sample dashboard</p>
      <h2>Explore the sample dashboard</h2>
      <p>Inspect a week of sample visits, compare traffic sources, and follow the pages people opened first.</p>
      <LandingProductPreview />
    </section>
  );
}
