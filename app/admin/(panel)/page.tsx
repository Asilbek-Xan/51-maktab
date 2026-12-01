import { cookies } from 'next/headers';
import Link from 'next/link';
import { Newspaper, MessageSquare, Users, Trophy, Image as ImageIcon, ArrowUpRight, Plus, School, ExternalLink, TrendingUp, TrendingDown, Inbox } from 'lucide-react';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';
import { ColumnChart, BarList, type Bar } from '@/components/admin/Charts';

export const dynamic = 'force-dynamic';

type Row = Record<string, unknown> & { id: number };
type ListResult = { count: number | null; rows: Row[] };

/** Bo'lim yozuvlari (statistika uchun ko'pi bilan 200 ta) va umumiy soni */
async function list(endpoint: string, token: string): Promise<ListResult> {
  try {
    const r = await fetch(`${PANEL_API_URL}/${endpoint}/?page_size=200`, { headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return { count: null, rows: [] };
    const d = await r.json();
    const rows: Row[] = Array.isArray(d) ? d : d.results ?? [];
    return { count: Array.isArray(d) ? d.length : (d.count ?? rows.length), rows };
  } catch { return { count: null, rows: [] }; }
}

async function me(token: string): Promise<string> {
  try {
    const r = await fetch(`${PANEL_API_URL}/me/`, { headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    const d = r.ok ? await r.json() : null;
    return typeof d?.username === 'string' ? d.username : '';
  } catch { return ''; }
}

const TZ = 'Asia/Tashkent';
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d); // 2026-11-30
const monthKey = (d: Date) => dayKey(d).slice(0, 7);
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const toDate = (v: unknown) => { const d = typeof v === 'string' ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };

/** Oxirgi `n` kun bo'yicha soni */
function perDay(rows: Row[], field: string, n: number): Bar[] {
  const counts = new Map<string, number>();
  rows.forEach((r) => { const d = toDate(r[field]); if (d) counts.set(dayKey(d), (counts.get(dayKey(d)) ?? 0) + 1); });
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 86_400_000);
    const k = dayKey(d);
    const [, m, day] = k.split('-');
    return { label: `${Number(day)}`, hint: `${Number(day)}-${MONTHS[Number(m) - 1]}`, value: counts.get(k) ?? 0 };
  });
}

/** Oxirgi `n` oy bo'yicha soni */
function perMonth(rows: Row[], field: string, n: number): Bar[] {
  const counts = new Map<string, number>();
  rows.forEach((r) => { const d = toDate(r[field]); if (d) counts.set(monthKey(d), (counts.get(monthKey(d)) ?? 0) + 1); });
  const [y, m] = monthKey(new Date()).split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const idx = y * 12 + (m - 1) - (n - 1 - i);
    const yy = Math.floor(idx / 12); const mm = idx % 12;
    const k = `${yy}-${String(mm + 1).padStart(2, '0')}`;
    return { label: MONTHS[mm], hint: `${MONTHS[mm]} ${yy}`, value: counts.get(k) ?? 0 };
  });
}

/** Maydon qiymati bo'yicha guruhlash (ko'pidan kamiga) */
function groupBy(rows: Row[], field: string): Bar[] {
  const counts = new Map<string, number>();
  rows.forEach((r) => { const v = String(r[field] ?? '').trim() || 'Ko‘rsatilmagan'; counts.set(v, (counts.get(v) ?? 0) + 1); });
  return Array.from(counts, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date())) % 24;
  if (h < 5) return 'Xayrli tun';
  if (h < 12) return 'Xayrli tong';
  if (h < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

export default async function Dashboard() {
  const token = (await cookies()).get(COOKIE)!.value;
  const [news, messages, teachers, achievements, banners, username] = await Promise.all([
    list('news', token), list('messages', token), list('teachers', token), list('achievements', token), list('banners', token), me(token),
  ]);

  const msgDays = perDay(messages.rows, 'created_at', 14);
  const msgWeek = msgDays.slice(-7).reduce((s, d) => s + d.value, 0);
  const msgPrevWeek = msgDays.slice(0, 7).reduce((s, d) => s + d.value, 0);
  const newsMonths = perMonth(news.rows, 'published_at', 6);
  const levels = groupBy(achievements.rows, 'level_label');
  const categories = groupBy(teachers.rows, 'category_label');
  const recentMsgs = [...messages.rows].sort((a, b) => (toDate(b.created_at)?.getTime() ?? 0) - (toDate(a.created_at)?.getTime() ?? 0)).slice(0, 5);
  const today = new Intl.DateTimeFormat('uz-UZ', { timeZone: TZ, dateStyle: 'full' }).format(new Date());

  const kpis = [
    { href: '/admin/news', label: 'Yangiliklar', value: news.count, Icon: Newspaper, tone: 'bg-brand-600 text-white' },
    { href: '/admin/messages', label: 'Murojaatlar', value: messages.count, Icon: MessageSquare, tone: 'bg-lime text-brand-900', extra: msgWeek ? `+${msgWeek} shu hafta` : undefined },
    { href: '/admin/teachers', label: 'Xodimlar', value: teachers.count, Icon: Users, tone: 'bg-brand-900 text-lime' },
    { href: '/admin/achievements', label: 'Yutuqlar', value: achievements.count, Icon: Trophy, tone: 'bg-brand-50 text-brand-600' },
    { href: '/admin/banners', label: 'Bannerlar', value: banners.count, Icon: ImageIcon, tone: 'bg-brand-500 text-white' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Salomlashish */}
      <section className="banner-blue overflow-hidden rounded-card p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[.2em] text-lime">{today}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{greeting()}{username ? `, ${username}` : ''}! 👋</h1>
            <p className="mt-2 max-w-lg text-white/85">Maktab saytining bugungi holati — raqamlar, grafiklar va so‘nggi murojaatlar.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/news" className="btn-ghost px-4 py-2.5"><Plus className="h-4 w-4" /> Yangilik</Link>
            <Link href="/admin/achievements" className="btn-ghost px-4 py-2.5"><Plus className="h-4 w-4" /> Yutuq</Link>
            <a href="/" target="_blank" className="btn-lime px-4 py-2.5"><ExternalLink className="h-4 w-4" /> Saytni ochish</a>
          </div>
        </div>
      </section>

      {/* Asosiy raqamlar */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <Link key={k.href} href={k.href} className="card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-600">
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-lime transition duration-300 group-hover:scale-x-100" />
            <div className="flex items-center justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${k.tone}`}><k.Icon className="h-5 w-5" /></span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-brand-600" />
            </div>
            <p className="mt-4 text-3xl font-bold tabular-nums">{k.value ?? '—'}</p>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[.14em] text-muted">{k.label}</p>
            {k.extra && <p className="mt-1 text-xs font-bold text-emerald-600">{k.extra}</p>}
          </Link>
        ))}
      </section>

      {/* Grafiklar */}
      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Murojaatlar — so‘nggi 14 kun</h2>
              <p className="text-sm text-slate-500">Saytdagi forma orqali kelgan murojaatlar soni, kunlar bo‘yicha</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold tabular-nums">{msgWeek}</p>
              <p className={`flex items-center justify-end gap-1 text-xs font-bold ${msgWeek >= msgPrevWeek ? 'text-emerald-600' : 'text-slate-500'}`}>
                {msgWeek >= msgPrevWeek ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />} shu hafta · o‘tgan hafta {msgPrevWeek}
              </p>
            </div>
          </div>
          <ColumnChart data={msgDays} />
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-bold">Yangiliklar — oylar bo‘yicha</h2>
          <p className="mb-5 text-sm text-slate-500">So‘nggi 6 oyda e’lon qilinganlar</p>
          <ColumnChart data={newsMonths} height={180} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-1 text-lg font-bold">Yutuqlar darajasi</h2>
          <p className="mb-5 text-sm text-slate-500">Maktabdan xalqarogacha</p>
          <BarList data={levels} empty="Hali yutuq kiritilmagan" />
        </div>
        <div className="card p-6">
          <h2 className="mb-1 text-lg font-bold">Xodimlar toifasi</h2>
          <p className="mb-5 text-sm text-slate-500">Malaka toifasi bo‘yicha taqsimot</p>
          <BarList data={categories} empty="Hali xodim kiritilmagan" />
        </div>
        <div className="card flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">So‘nggi murojaatlar</h2>
            <Link href="/admin/messages" className="text-sm font-bold text-brand-700 hover:underline">Barchasi</Link>
          </div>
          {recentMsgs.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center text-sm text-slate-400"><Inbox className="h-8 w-8" /> Hozircha murojaat yo‘q</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentMsgs.map((m) => {
                const name = String(m.name ?? 'Noma’lum');
                const d = toDate(m.created_at);
                return (
                  <li key={m.id} className="flex gap-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-extrabold text-brand-700">{name.trim().charAt(0).toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="flex items-baseline gap-2 text-sm"><b className="truncate">{name}</b>{d && <span className="shrink-0 text-xs text-slate-400">{new Intl.DateTimeFormat('uz-UZ', { timeZone: TZ, day: 'numeric', month: 'short' }).format(d)}</span>}</p>
                      <p className="line-clamp-1 text-sm text-slate-500">{String(m.message ?? '')}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <Link href="/admin/school" className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><School className="h-6 w-6" /></span>
        <div className="flex-1"><p className="font-extrabold">Maktab ma’lumotlari va logotip</p><p className="text-sm text-slate-500">Manzil, telefon, direktor murojaati, ijtimoiy tarmoqlar</p></div>
        <ArrowUpRight className="h-5 w-5 text-slate-300 transition group-hover:text-brand-600" />
      </Link>
    </div>
  );
}
