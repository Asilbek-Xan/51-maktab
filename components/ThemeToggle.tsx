'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

/** Kun / tun rejimi. Tanlov localStorage'da saqlanadi; tanlanmagan bo'lsa — kunduzgi rejim. */
export function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.add('theme-anim');
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* private rejim */ }
  window.setTimeout(() => root.classList.remove('theme-anim'), 400);
}

export default function ThemeToggle({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);

  const toggle = () => { const next = !dark; setDark(next); applyTheme(next); };
  const label = dark ? 'Kunduzgi rejim' : 'Tungi rejim';

  return (
    <button type="button" onClick={toggle} aria-label={label} title={label}
      className={`group relative inline-flex items-center gap-3 ${className}`}>
      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-ink/20 transition hover:border-ink/40">
        <Sun className={`absolute h-[18px] w-[18px] text-amber-500 transition duration-500 ${dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
        <Moon className={`absolute h-[18px] w-[18px] text-brand-300 transition duration-500 ${dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
      </span>
      {withLabel && <span className="text-sm font-semibold">{dark === null ? 'Rejim' : label}</span>}
    </button>
  );
}
