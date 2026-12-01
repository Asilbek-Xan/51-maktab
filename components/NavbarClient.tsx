'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Phone } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { name: 'Maktab haqida', href: '/biz-haqimizda' },
  { name: 'Rahbariyat', href: '/rahbariyat' },
  { name: 'Yutuqlar', href: '/yutuqlar' },
  { name: 'Yangiliklar', href: '/yangiliklar' },
  { name: 'Aloqa', href: '/aloqa' },
];

/**
 * Sahifa tepasida — ko'k (hero/banner bilan bir butun), pastga aylantirilganda — oq.
 * Ko'k blok bo'lmagan sahifalarda (masalan, yangilik matni) ham ko'k bo'lib turadi va oq bo'lib o'tadi.
 */
export default function NavbarClient({ phone, logo, name, subtitle }: { phone: string; logo: React.ReactNode; name: string; subtitle: string }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/'));
  const tel = phone ? `tel:${phone.replace(/[^+\d]/g, '')}` : '/aloqa';

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const solid = scrolled || open; // oq holat
  const link = (active: boolean) => `relative whitespace-nowrap py-1 text-[15px] font-medium transition after:absolute after:-bottom-1 after:left-0 after:h-[3px] after:transition-all ${
    solid
      ? `${active ? 'text-brand-600 after:w-full' : 'text-ink hover:text-brand-600 after:w-0 hover:after:w-full'} after:bg-brand-600`
      : `${active ? 'text-white after:w-full' : 'text-white/85 hover:text-white after:w-0 hover:after:w-full'} after:bg-lime`
  }`;

  return (
    <header className={`sticky top-0 z-50 transition-[background-color,box-shadow] duration-300 ${solid ? 'bg-white/95 shadow-[0_1px_0_#e3e8f7,0_8px_30px_-12px_rgba(2,11,58,.25)] backdrop-blur-md' : 'bg-brand-600 text-white'}`}>
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
          <span className={`rounded-full p-0.5 ${solid ? '' : 'bg-white'}`}>{logo}</span>
          <span className="leading-tight">
            <span className="block text-[17px] font-bold tracking-tight">{name}</span>
            <span className={`block max-w-[13rem] truncate font-mono text-[10px] uppercase tracking-[.16em] ${solid ? 'text-brand-600' : 'text-lime'}`}>{subtitle}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
          <Link href="/" className={link(isActive('/'))}>Bosh sahifa</Link>
          {navLinks.map((item) => (
            <Link key={item.href} href={item.href} className={link(isActive(item.href))}>{item.name}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className={solid ? '' : '[&>button>span]:border-white/40 [&>button>span]:bg-white/10'}><ThemeToggle /></span>
          <a href={tel} className="btn-lime hidden px-5 py-3 text-[12px] sm:inline-flex">
            <Phone className="h-4 w-4" /> {phone ? phone : 'Bog‘lanish'}
          </a>
          <button onClick={() => setOpen(!open)} className={`rounded-lg p-2.5 lg:hidden ${solid ? 'hover:bg-slate-100' : 'hover:bg-white/10'}`} aria-label="Menyu" aria-expanded={open}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-1 border-t border-line bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          {[{ name: 'Bosh sahifa', href: '/' }, ...navLinks].map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`block rounded-lg px-4 py-3 font-medium ${isActive(item.href) ? 'border-l-4 border-lime bg-brand-50 text-brand-700' : 'hover:bg-slate-100'}`}>
              {item.name}
            </Link>
          ))}
          <a href={tel} className="btn-lime mt-3 w-full"><Phone className="h-4 w-4" /> {phone || 'Bog‘lanish'}</a>
        </div>
      )}
    </header>
  );
}
