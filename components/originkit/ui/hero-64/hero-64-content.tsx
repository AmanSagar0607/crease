'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import s from './hero-64.module.css';

const StillSunsetMeadow = dynamic(() => import('./still-sunset-meadow'), { ssr: false });

export default function Hero64Content() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [renderScene, setRenderScene] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setRenderScene(!motion.matches);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        update();
        observer.disconnect();
      }
    }, { rootMargin: '120px' });
    if (sceneRef.current) observer.observe(sceneRef.current);
    motion.addEventListener('change', update);
    return () => { observer.disconnect(); motion.removeEventListener('change', update); };
  }, []);

  return (
    <section className={s.hero} aria-labelledby="hero-heading">
      <div className={s.copy}>
        <a className={s.eyebrow} href="#preview"><span aria-hidden="true" />A little clarity. A lot of possibility.</a>
        <h1 className={s.title} id="hero-heading">Know who visits.<br /><span>Understand what works.</span></h1>
        <p className={s.description}>You planted the idea. See how it grows.<br className={s.desktopBreak} /> Meet your visitors, follow their journeys, and find what brings them back.</p>
        <div className={s.actions}>
          <Link className={s.primary} href="/sign-up">Start tracking for free <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <a className={s.secondary} href="#preview">Explore the demo <ArrowDown size={16} aria-hidden="true" /></a>
        </div>
        <p className={s.note}>Open source analytics. Built for independent developers.</p>
      </div>
      <div className={s.scene} ref={sceneRef} aria-hidden="true">
        <div className={s.fallback} />
        {renderScene && <StillSunsetMeadow sky={{ top: '#f0efeb', horizon: '#efb29b', glow: '#ffdc9d' }} haze={4} speed={3} hover={6} cloudSpeed={1} wind={3} grass={4} flowers={3.7} depthBlur={3} />}
        <div className={s.fade} />
        <div className={s.sceneCaption}><span />Small beginnings. Clearer growth.</div>
      </div>
    </section>
  );
}
