import Link from 'next/link';
import { MapPin, Phone, Mail, Send, Instagram, Facebook, Youtube, ArrowRight } from 'lucide-react';
import { safeGet, SchoolProfile } from '@/lib/api';
import SchoolLogo from './SchoolLogo';
import { schoolGeo } from '@/lib/site';

const sections = [
  { name: 'Maktab haqida', href: '/biz-haqimizda' },
  { name: 'Rahbariyat va jamoa', href: '/rahbariyat' },
  { name: 'O‘quvchilar yutuqlari', href: '/yutuqlar' },
  { name: 'Yangiliklar', href: '/yangiliklar' },
  { name: 'Aloqa', href: '/aloqa' },
];
const resources = [
  { name: 'Elektron kundalik — eMaktab', href: 'https://emaktab.uz' },
  { name: 'Video darsliklar — maktab.uz', href: 'https://maktab.uz' },
  { name: 'Elektron kutubxona — kitob.uz', href: 'https://kitob.uz' },
  { name: 'Maktabgacha va maktab ta’limi vazirligi', href: 'https://uzedu.uz' },
];

export default async function Footer() {
  const school = await safeGet<SchoolProfile>('/school/');
  const socials = [
    { href: school?.telegram, Icon: Send, label: 'Telegram' },
    { href: school?.instagram, Icon: Instagram, label: 'Instagram' },
    { href: school?.facebook, Icon: Facebook, label: 'Facebook' },
    { href: school?.youtube, Icon: Youtube, label: 'YouTube' },
  ].filter((s) => s.href);

  return (
    <footer className="mt-20">
      {/* Yakuniy chaqiriq bandi */}
      <section className="banner-navy relative overflow-hidden text-white">
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-4 select-none font-mono text-[14rem] font-bold leading-none text-white/[.04]">51</span>
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="font-mono text-[12px] font-bold uppercase tracking-[.24em] text-lime">Birgalikda</p>
            <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-[2.6rem]">Farzandingiz kelajagini <span className="text-lime">birga quramiz</span></h2>
            <p className="mt-4 text-white/70">Savol yoki taklifingiz bormi? Maktab ma’muriyatiga yozing yoki qo‘ng‘iroq qiling.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/aloqa" className="btn-lime">Murojaat yuborish <ArrowRight className="h-4 w-4" /></Link>
            {school?.phone && <a href={`tel:${school.phone.replace(/[^+\d]/g, '')}`} className="btn-ghost"><Phone className="h-4 w-4" /> {school.phone}</a>}
          </div>
        </div>
      </section>
      <div className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <SchoolLogo src={school?.logo} alt={school?.name || '51-maktab'} size={48} />
            <span className="leading-tight"><span className="block font-bold">{school?.short_name || '51-sonli maktab'}</span><span className="block font-mono text-[10px] uppercase tracking-[.18em] text-brand-600">Muzrabot tumani</span></span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            {school?.tagline || 'Surxondaryo viloyati Muzrabot tumani 51-sonli umumiy o‘rta ta’lim maktabi.'}
          </p>
          {socials.length > 0 && (
            <div className="flex gap-2">
              {socials.map(({ href, Icon, label }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink transition hover:border-brand-600 hover:bg-brand-600 hover:text-white"><Icon className="h-4 w-4" /></a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-5 font-mono text-[12px] font-bold uppercase tracking-[.2em] text-brand-600">Maktab</h3>
          <ul className="space-y-3 text-[15px] text-muted">
            {sections.map((i) => <li key={i.href}><Link href={i.href} className="transition hover:text-brand-600">{i.name}</Link></li>)}
          </ul>
        </div>

        <div>
          <h3 className="mb-5 font-mono text-[12px] font-bold uppercase tracking-[.2em] text-brand-600">Foydali</h3>
          <ul className="space-y-3 text-[15px] text-muted">
            {resources.map((i) => <li key={i.href}><a href={i.href} target="_blank" rel="noreferrer" className="transition hover:text-brand-600">{i.name}</a></li>)}
          </ul>
        </div>

        <div>
          <h3 className="mb-5 font-mono text-[12px] font-bold uppercase tracking-[.2em] text-brand-600">Aloqa</h3>
          <ul className="space-y-3 text-[15px] text-muted">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><a href={schoolGeo(school).linkUrl} target="_blank" rel="noreferrer">{school?.address || 'Surxondaryo viloyati, Muzrabot tumani'}</a></li>
            {school?.phone && <li className="flex gap-2.5"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><a href={`tel:${school.phone.replace(/[^+\d]/g, '')}`}>{school.phone}</a></li>}
            {school?.email && <li className="flex gap-2.5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><a href={`mailto:${school.email}`}>{school.email}</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {school?.name || '51-sonli maktab'}. Barcha huquqlar himoyalangan.</p>
          <p className="font-mono text-[11px] uppercase tracking-[.16em]">Bilim · Tarbiya · Kelajak</p>
        </div>
      </div>
      </div>
    </footer>
  );
}
