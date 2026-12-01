import { Reveal } from '@/components/ui/reveal';
import h from '../home.module.css';

export default function QuoteStrip() {
  return (
    <Reveal><figure className={h.quote}>
      <blockquote>“Built in the open, without a growth team.”</blockquote>
      <figcaption><span className={h.quoteAvatar} aria-hidden="true">A</span><span><strong>Aman</strong><br />Independent developer</span></figcaption>
    </figure></Reveal>
  );
}
