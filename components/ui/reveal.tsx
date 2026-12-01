'use client';

import { createElement, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';

export function Reveal({ children, as = 'div', i = 0, y = 10, delay }: { children: ReactNode; as?: ElementType; i?: number; y?: number; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      element.classList.add('is-in');
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { element.classList.add('is-in'); observer.disconnect(); }
    }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return createElement(as, { ref, className: 'reveal', style: { '--i': i, '--reveal-y': `${y}px`, '--reveal-delay': `${delay ?? i * 80}ms` } as CSSProperties }, children);
}
