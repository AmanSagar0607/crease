import Link from 'next/link';
import { AnnotatedText } from '@/components/underlines/annotated-text';
import PlatformLogo, { platforms } from '../platform-logos';
import s from '../landing.module.css';
import h from '../home.module.css';
import HeroGraphic from './HeroGraphic';

export default function Hero() {
  return (
    <section className={h.hero}>
      <div>
        <a className={h.heroBadge} href="#preview">Open source web analytics <span aria-hidden="true">↘</span></a>
        <h1>See what happens <AnnotatedText>after you ship.</AnnotatedText></h1>
        <p>Find out who visits, where they come from, and what they do on your site. Built for independent developers.</p>
        <div className={h.actions}>
          <Link className={h.primary} href="/sign-up">Start free ↗</Link>
          <a className={h.secondary} href="#preview">Explore the demo ↓</a>
        </div>
        <div className={h.compatibility}>
          <span>Works with</span>
          <ul aria-label="Supported platforms">
            {platforms.map(({ id, label }) => (
              <li key={id} title={label}><span className={s.srOnly}>{label}</span><PlatformLogo id={id} /></li>
            ))}
          </ul>
        </div>
      </div>
      <HeroGraphic />
    </section>
  );
}
