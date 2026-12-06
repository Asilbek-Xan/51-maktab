import { cookies } from 'next/headers';
import Link from 'next/link';
import { Activity, ArrowUpRight, BarChart3, Image, LayoutDashboard, Medal, MessageSquare, Newspaper, School, Users } from 'lucide-react';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';
import { dateLabel } from '@/lib/api';

export const dynamic = 'force-dynamic';

const sections = [
  { key: 'news', label: 'Yangiliklar', Icon: Newspaper, trend: 'published_at', visibility: 'is_published' },
  { key: 'messages', label: 'Murojaatlar', Icon: MessageSquare, trend: 'created_at', visibility: null },
  { key: 'achievements', label: 'Yutuqlar', Icon: Medal, trend: 'date', visibility: 'is_published' },
  { key: 'teachers', label: 'Xodimlar', Icon: Users, trend: null, visibility: 'is_active' },
  { key: 'banners', label: 'Bannerlar', Icon: Image, trend: null, visibility: 'is_active' },
] as const;
const trends = [sections[0], sections[1], sections[2]];
const trendColors = ['bg-blue-500', 'bg-teal-500', 'bg-amber-500'];
const SAMPLE_SIZE = 200;
const LEVELS = ['maktab', 'tuman', 'viloyat', 'respublika', 'xalqaro'] as const;

type Entry = {
  id: number;
  title?: string;
  published_at?: string | null;
  created_at?: string | null;
  date?: string | null;
  level?: string;
  is_published?: boolean;
  is_active?: boolean;
};
type PanelList = { total: number; entries: Entry[] };

async function getList(endpoint: string, token: string, pageSize: number): Promise<PanelList | null> {
  try {
    const response = await fetch(`${PANEL_API_URL}/${endpoint}/?page_size=${pageSize}`, {
      headers: { Authorization: `Token ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (Array.isArray(data)) return { total: data.length, entries: data };
    if (!Array.isArray(data?.results)) return null;
    return { total: typeof data.count === 'number' ? data.count : data.results.length, entries: data.results };
  } catch {
    return null;
  }
}

const monthId = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Samarkand', year: 'numeric', month: '2-digit' });
const monthName = new Intl.DateTimeFormat('uz-UZ', { timeZone: 'Asia/Samarkand', month: 'short' });
const monthKey = (date: Date) => monthId.format(date);

function getMonths() {
  const current = monthId.formatToParts(new Date());
  const year = Number(current.find(part => part.type === 'year')?.value);
  const month = Number(current.find(part => part.type === 'month')?.value);
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 6 + index, 15));
    return { key: monthKey(date), label: monthName.format(date) };
  });
}

export default async function Dashboard() {
  const token = cookies().get(COOKIE)!.value;
  const data = await Promise.all(sections.map(({ key }) => getList(key, token, SAMPLE_SIZE)));
  const months = getMonths();
  const monthly = trends.map(({ trend }, index) => {
    const list = data[index];
    if (!list) return null;
    const counts = new Map<string, number>();
    for (const entry of list.entries) {
      if (trend === 'published_at' && entry.is_published === false) continue;
      const value = entry[trend];
      if (!value) continue;
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) continue;
      const key = monthKey(date);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return months.map(({ key }) => counts.get(key) ?? 0);
  });
  const chartMax = Math.max(1, ...monthly.flatMap(counts => counts ?? []));
  const partial = trends.some((_, i) => data[i] && data[i]!.total > data[i]!.entries.length);
  const achievements = data[2]?.entries;
  const achievementLevels = LEVELS.map(level => ({
    name: level.charAt(0).toUpperCase() + level.slice(1),
    count: achievements?.filter(entry => entry.level === level).length ?? 0,
  }));
  const recentNews = [...(data[0]?.entries ?? [])]
    .filter(entry => entry.published_at && entry.title && entry.is_published !== false)
    .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="banner-blue relative flex flex-wrap items-center justify-between gap-5 rounded-4xl px-6 py-7 text-white sm:px-8">
        <div className="flex items-center gap-4">
          <div className="hidden rounded-2xl bg-white/15 p-3 sm:block"><LayoutDashboard aria-hidden="true" className="h-7 w-7" /></div>
          <div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Bosh panel</h1><p className="mt-1 text-sm text-white/90">Sayt kontenti va murojaatlar tahlili</p></div>
        </div>
        <Link href="/admin/school" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold hover:bg-white/25"><School aria-hidden="true" className="h-4 w-4" /> Maktab ma’lumotlari <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
      </header>

      <section aria-label="Bo‘limlar bo‘yicha jami" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {sections.map(({ key, Icon, label, visibility }, index) => {
          const list = data[index];
          const visible = visibility && list && list.entries.length === list.total && list.entries.every(entry => typeof entry[visibility] === 'boolean')
            ? list.entries.filter(entry => entry[visibility]).length : null;
          return <Link key={key} href={`/admin/${key}`} className="card group min-w-0 p-4 transition hover:shadow-lg sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Icon aria-hidden="true" className="h-5 w-5" /></div>
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-brand-700" />
            </div>
            <p className="mt-4 text-3xl font-extrabold tabular-nums" aria-label={list ? undefined : 'Ma’lumot yuklanmadi'}>{list?.total ?? '—'}</p>
            <p className="mt-1 text-sm font-semibold text-slate-500">{label}</p>
            {visible !== null && <p className="mt-1 text-xs font-semibold text-brand-700">{visible} ta saytda</p>}
          </Link>;
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="card p-5 sm:p-6" aria-labelledby="activity-heading">
          <div className="flex items-start gap-3">
            <BarChart3 aria-hidden="true" className="mt-0.5 h-5 w-5 text-brand-700" />
            <div><h2 id="activity-heading" className="font-extrabold">Olti oylik faollik</h2><p className="mt-0.5 text-sm text-slate-500">Yangilikning e’lon sanasi, murojaat va yutuq sanasi bo‘yicha</p></div>
          </div>
          {monthly.every(series => series === null) ? <p className="py-12 text-center text-sm text-slate-500">Ma’lumot yuklanmadi.</p> : (
            <figure className="mt-5">
              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold text-slate-600">
                {trends.map(({ label }, index) => <li key={label} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${trendColors[index]}`} />{label}{monthly[index] === null && ' (yuklanmadi)'}</li>)}
              </ul>
              <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-2" aria-hidden="true">
                <div className="flex h-36 flex-col justify-between pb-1 text-xs font-semibold tabular-nums text-slate-500"><span>{chartMax}</span><span>0</span></div>
                <div className="grid grid-cols-6 gap-1 sm:gap-3">
                  {months.map((month, index) => (
                    <div key={month.key} className="min-w-0 text-center">
                      <div className="flex h-36 items-end justify-center gap-0.5 border-b border-slate-200 sm:gap-1">
                        {monthly.map((series, seriesIndex) => {
                          const count = series?.[index] ?? 0;
                          return <div key={seriesIndex} className={`w-2.5 rounded-t-sm sm:w-5 ${trendColors[seriesIndex]}`} style={{ height: `${count / chartMax * 100}%` }} title={`${trends[seriesIndex].label}: ${count}`} />;
                        })}
                      </div>
                      <div className="mt-2 truncate text-xs font-bold text-slate-600">{month.label}</div>
                    </div>
                  ))}
                </div>
              </div>
              <table className="sr-only">
                <caption>Olti oylik faollik</caption>
                <thead><tr><th scope="col">Oy</th>{trends.map(({ label }) => <th key={label} scope="col">{label}</th>)}</tr></thead>
                <tbody>{months.map((month, index) => <tr key={month.key}><th scope="row">{month.label}</th>{monthly.map((series, i) => <td key={i}>{series?.[index] ?? 'Yuklanmadi'}</td>)}</tr>)}</tbody>
              </table>
              {partial && <figcaption className="mt-4 text-xs text-slate-500">Grafik har bir bo‘limning yuklangan yozuvlarini qamrab oladi. Jami sonlar yuqorida berilgan.</figcaption>}
            </figure>
          )}
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="levels-heading">
          <div className="flex items-center gap-3"><Medal aria-hidden="true" className="h-5 w-5 text-brand-700" /><h2 id="levels-heading" className="font-extrabold">Daraja bo‘yicha yutuqlar</h2></div>
          {achievements ? (
            <ul className="mt-5 space-y-3">
              {achievementLevels.map(({ name, count }) => (
                <li key={name}>
                  <div className="mb-1 flex justify-between gap-3 text-sm"><span className="font-semibold text-slate-600">{name}</span><span className="font-bold tabular-nums">{count}</span></div>
                  <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${count / Math.max(1, achievements.length) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="py-12 text-center text-sm text-slate-500">Ma’lumot yuklanmadi.</p>}
          {data[2] && data[2].total > data[2].entries.length && <p className="mt-4 text-xs text-slate-500">Hisob yuklangan {data[2].entries.length} ta yutuq bo‘yicha.</p>}
        </section>
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="news-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><Activity aria-hidden="true" className="h-5 w-5 text-brand-700" /><h2 id="news-heading" className="font-extrabold">So‘nggi e’lon qilingan yangiliklar</h2></div>
          <Link href="/admin/news" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline">Barchasi <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>
        {recentNews.length ? (
          <ul className="mt-3">
            {recentNews.map(entry => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-100 py-3 last:border-0"><span className="text-sm font-semibold">{entry.title}</span><span className="text-xs font-semibold text-slate-500">{dateLabel(entry.published_at)}</span></li>)}
          </ul>
        ) : <p className="mt-4 text-sm text-slate-500">{data[0] ? 'E’lon qilingan yangiliklar yo‘q.' : 'Ma’lumot yuklanmadi.'}</p>}
      </section>
    </div>
  );
}
