'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';

export interface HeroSlide { title?: string; text: string; image: string | null; href: string; button: string }

const INTERVAL = 7000;

/** Fondagi chiziqli globus (bezak, faqat SVG — rasm yuklanmaydi) */
function Globe({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.2" className={className} aria-hidden="true">
      <circle cx="200" cy="200" r="190" />
      <ellipse cx="200" cy="200" rx="95" ry="190" />
      <ellipse cx="200" cy="200" rx="150" ry="190" />
      <line x1="200" y1="10" x2="200" y2="390" />
      <ellipse cx="200" cy="200" rx="190" ry="70" />
      <ellipse cx="200" cy="200" rx="190" ry="135" />
      <line x1="10" y1="200" x2="390" y2="200" />
    </svg>
  );
}

/** Bosh sahifa bannerlari: bir nechta bo'lsa navbat bilan almashadi */
export default function HeroSlider({ slides, heading, district, workingHours, teachersCount }: { slides: HeroSlide[]; heading?: string; district: string; workingHours?: string; teachersCount?: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => setI((p) => (p + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = setInterval(() => go(1), INTERVAL);
    return () => clearInterval(t);
  }, [n, paused, go]);

  const s = slides[i] ?? slides[0];
  const withImage = slides.some((x) => x.image);

  return (
    <section
      className="banner-blue overflow-hidden text-white"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      aria-roledescription={n > 1 ? 'karusel' : undefined}
    >
      {/* Chap pastdagi katta "51" bezagi */}
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-6 select-none font-mono text-[16rem] font-bold leading-none text-white/[.06]">51</span>

      <div className={`mx-auto grid max-w-7xl items-center gap-12 px-4 pb-36 pt-14 sm:px-6 lg:pb-44 lg:pt-20 ${withImage ? 'lg:grid-cols-[1.12fr_.88fr]' : ''}`}>
        <div className="hero-seq">
          <p className="font-mono text-[12px] font-bold uppercase tracking-[.32em] text-lime">{district}</p>
          {workingHours && (
            <span className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/[.08] px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[.08em] backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_0_4px_rgba(198,255,61,.25)]" />
              Qabul: {workingHours}
            </span>
          )}
          {heading && <p className="mt-6 text-base font-semibold text-white/85 sm:text-lg">{heading}</p>}
          <h1 className="mt-4 max-w-2xl text-[2.6rem] font-bold leading-[1.06] sm:text-6xl lg:text-[4.1rem]">
            <span className="text-lime">51-sonli maktab</span> — Muzrabot tumani
          </h1>
          <div key={i} className="mt-6 animate-[fade-up_.5s_ease] space-y-2" aria-live={paused ? 'polite' : 'off'}>
            {n > 1 && s.title && <p className="text-lg font-semibold text-lime">{s.title}</p>}
            {s.text && <p className="line-clamp-4 max-w-xl text-lg leading-relaxed text-white/85 sm:text-[19px]">{s.text}</p>}
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href={s.href} className="btn-lime">{s.button} <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/biz-haqimizda" className="btn-ghost">Maktab haqida</Link>
          </div>
          {n > 1 && (
            <div className="mt-8 flex items-center gap-3">
              <button type="button" onClick={() => go(-1)} aria-label="Oldingi banner" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 transition hover:bg-white/10"><ChevronLeft className="h-5 w-5" /></button>
              <div className="flex gap-2">
                {slides.map((_, k) => (
                  <button key={k} type="button" onClick={() => setI(k)} aria-label={`${k + 1}-banner`} aria-current={k === i || undefined}
                    className={`h-1.5 transition-all ${k === i ? 'w-8 bg-lime' : 'w-4 bg-white/35 hover:bg-white/60'}`} />
                ))}
              </div>
              <button type="button" onClick={() => go(1)} aria-label="Keyingi banner" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 transition hover:bg-white/10"><ChevronRight className="h-5 w-5" /></button>
            </div>
          )}
        </div>

        {withImage && (
          <div className="relative mx-auto w-full max-w-[540px] pb-14 pl-2 pt-4">
            <Globe className="pointer-events-none absolute -left-[6%] -top-[14%] w-[112%] text-white/25" />
            {/* Yashil burchak */}
            <span aria-hidden="true" className="absolute left-0 top-0 h-12 w-12 border-l-4 border-t-4 border-lime" />
            <div className="relative ml-4 mt-4 aspect-[4/3.4] overflow-hidden rounded-xl border-[5px] border-white shadow-[0_30px_60px_-25px_rgba(2,11,58,.7)]">
              {slides.map((x, k) => x.image && (
                <Image key={k} src={x.image} alt={x.title || 'Muzrabot tumani 51-sonli maktabi'} priority={k === 0} fetchPriority={k === 0 ? 'high' : 'low'} loading={k === 0 ? undefined : 'lazy'}
                  width={900} height={760} sizes="(max-width: 1024px) 100vw, 45vw"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${k === i ? 'opacity-100' : 'opacity-0'}`} aria-hidden={k !== i} />
              ))}
            </div>
            <div className="absolute bottom-0 left-0 flex items-center gap-3 rounded-lg border-l-4 border-lime bg-white px-4 py-3 text-ink shadow-[0_24px_50px_-20px_rgba(2,11,58,.55)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-white"><GraduationCap className="h-5 w-5" /></span>
              <span>
                <small className="block font-mono text-[10px] uppercase tracking-[.14em] text-muted">{teachersCount ? 'Pedagog xodimlar' : 'Umumiy o‘rta ta’lim'}</small>
                <b className="text-[15px]">{teachersCount ? `${teachersCount} nafar ustoz` : '1–11-sinflar'}</b>
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
