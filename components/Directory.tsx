'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Search, FileText } from 'lucide-react';
import type { TeacherItem } from '@/lib/api';
import { readResume } from '@/lib/resume';
import { initials, norm } from '@/lib/person';

export function Resume({ bio }: { bio?: string }) {
  const { text, link } = readResume(bio?.trim());
  if (!text && !link) return null;
  return <div className="mt-3 text-sm">
    {text && <details className="resume">
      <summary className="cursor-pointer font-bold text-brand-700">Rezyumeni ko‘rish</summary>
      <p className="mt-2 whitespace-pre-wrap break-words border-l-2 border-brand-300 pl-3 leading-relaxed text-slate-600">{text}</p>
    </details>}
    {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
      <FileText size={16} /> Rezyume faylini ochish ↗
    </a>}
  </div>;
}

/** Rahbariyat tartibi: direktor (0) → o'rinbosarlar (1); rahbar bo'lmasa -1 */
function leaderRank(position?: string | null) {
  const p = norm(position);
  if (!p.includes('direktor')) return -1;
  return p.includes('orinbosar') ? 1 : 0;
}

/** Dars bermaydigan xodimlar uchun "fan" saytda ko'rsatilmaydi */
const NO_SUBJECT = new Set(['dars bermaydi', 'boshqaruv']);

function PersonCard({ t, lead }: { t: TeacherItem; lead?: boolean }) {
  const photo = t.photo;
  const subject = t.subject && !NO_SUBJECT.has(norm(t.subject)) ? t.subject : '';
  const size = lead ? 'h-[72px] w-[72px]' : 'h-14 w-14';
  const main = t.position || subject;
  const extra = [t.position && subject ? subject : '', t.experience_years ? `${t.experience_years} yil tajriba` : ''].filter(Boolean).join(' · ');
  return (
    <div className="card profile-card flex items-start gap-4 p-4">
      {photo
        ? <Image src={photo} alt={`${t.full_name} — ${main || 'maktab xodimi'}`} loading="lazy" width={lead ? 72 : 56} height={lead ? 72 : 56} sizes={lead ? '72px' : '56px'} className={`${size} shrink-0 rounded-full object-cover`} />
        : <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-extrabold text-brand-600`}>{initials(t.full_name)}</span>}
      <div className="min-w-0 flex-1 break-words">
        <p className="font-extrabold leading-snug">{t.full_name}</p>
        {main && <p className={`text-sm ${lead ? 'font-semibold text-brand-700' : 'text-slate-500'}`}>{main}</p>}
        {extra && <p className="text-xs text-slate-400">{extra}</p>}
        <Resume bio={t.bio} />
      </div>
    </div>
  );
}


export default function Directory({ all, name }: { all: TeacherItem[]; name?: string | null }) {
  const [query, setQuery] = useState('');
  const filtered = all.filter(t => norm([t.full_name, t.position, t.subject, t.category_label].join(' ')).includes(norm(query)));
  const directorName = norm(name);
  // Direktor yuqorida alohida kartochkada ko'rsatiladi — ro'yxatda takrorlanmasin
  const isDirectorCard = (t: TeacherItem) => !!directorName && norm(t.full_name) === directorName;
  const leaders = filtered.filter((t) => leaderRank(t.position) >= 0 && !isDirectorCard(t))
    .sort((a, b) => leaderRank(a.position) - leaderRank(b.position));
  const groups = new Map<string, TeacherItem[]>();
  filtered.filter((t) => leaderRank(t.position) < 0 && !isDirectorCard(t)).forEach((t) => {
    const key = t.category_label || 'Pedagoglar';
    groups.set(key, [...(groups.get(key) ?? []), t]);
  });

  const count = filtered.filter(t => !isDirectorCard(t)).length;
  if (!all.some(t => !isDirectorCard(t))) return null;
  return <>
    <div className="flex flex-wrap items-center gap-4">
      <label className="relative min-w-0 flex-1">
        <Search className="absolute left-4 top-3.5 text-slate-500" size={20} />
        <input type="search" aria-label="Xodimlarni izlash" className="field pl-12"
          placeholder="Ism, fan yoki lavozim…" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <span aria-live="polite" className="rounded-full bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700">{count} xodim</span>
    </div>
    {!count && <p>Hech kim topilmadi. <button className="font-bold text-brand-700" onClick={() => setQuery('')}>Qidiruvni tozalash</button></p>}

    {leaders.length > 0 && (
      <section>
        <h2 className="mb-6 text-2xl font-extrabold tracking-tight">Rahbariyat</h2>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{leaders.map((t) => <PersonCard key={t.id} t={t} lead />)}</div>
      </section>
    )}
    {Array.from(groups.entries()).map(([label, list]) => (
      <section key={label}>
        <h2 className="mb-6 text-2xl font-extrabold tracking-tight">{label} <span className="text-base font-bold text-slate-400">· {list.length}</span></h2>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((t) => <PersonCard key={t.id} t={t} />)}</div>
      </section>
    ))}
  </>;
}
