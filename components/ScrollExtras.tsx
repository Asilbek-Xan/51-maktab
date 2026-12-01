'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/** Sahifa tepasida o'qish progressi va pastda "yuqoriga" tugmasi */
export default function ScrollExtras() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        setP(h > 0 ? Math.min(1, window.scrollY / h) : 0);
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-lime" style={{ transform: `scaleX(${p})` }} />
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Sahifa boshiga qaytish"
        className={`fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-lg bg-brand-600 text-white shadow-lg shadow-brand-600/30 ring-2 ring-lime/0 hover:ring-lime transition duration-300 hover:-translate-y-1 hover:bg-brand-700 ${p > 0.08 ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
        <ArrowUp className="h-5 w-5" />
      </button>
    </>
  );
}
