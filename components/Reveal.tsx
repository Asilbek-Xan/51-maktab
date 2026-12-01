'use client';

import { useEffect, useRef } from 'react';

/** Ekranga kirganda pastdan silliq paydo bo'ladi. `delay` — ms. */
export default function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: {
  children: React.ReactNode; className?: string; delay?: number; as?: 'div' | 'section' | 'li';
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { el.classList.add('is-visible'); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('is-visible'); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</Tag>
  );
}
