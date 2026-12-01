'use client';

import { useRef, type PointerEvent } from 'react';
import h from '../home.module.css';

export default function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const element = ref.current;
    if (!element || event.pointerType !== 'mouse') return;
    const bounds = element.getBoundingClientRect();
    element.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
    element.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
  };
  return <div ref={ref} className={h.footerWordmark} onPointerMove={onMove} aria-hidden="true"><span>zappa</span><span className={h.footerSpotlight}>zappa</span></div>;
}
