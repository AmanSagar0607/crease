import h from '../home.module.css';

export default function QuoteStrip() {
  return (
    <figure className={h.quote}>
      <blockquote>“Built in the open, without a growth team.”</blockquote>
      <figcaption>Aman, independent developer</figcaption>
    </figure>
  );
}
