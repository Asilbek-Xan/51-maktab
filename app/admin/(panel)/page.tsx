import { cookies } from 'next/headers';
import Link from 'next/link';
import { COOKIE, RESOURCES } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';

export const dynamic = 'force-dynamic';

async function count(endpoint: string, token: string): Promise<number | null> {
  try {
    const r = await fetch(`${PANEL_API_URL}/${endpoint}/?page_size=1`, { headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d) ? d.length : (d.count ?? null);
  } catch { return null; }
}

export default async function Dashboard() {
  const token = (await cookies()).get(COOKIE)!.value;
  const list = RESOURCES.filter((r) => !r.singleton);
  const counts = await Promise.all(list.map((r) => count(r.endpoint, token)));

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div><h1 className="text-3xl font-extrabold tracking-tight">Bosh panel</h1><p className="mt-1 text-slate-500">Sayt kontentini shu yerdan boshqaring.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r, i) => (
          <Link key={r.key} href={`/admin/${r.key}`} className="rounded-3xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-semibold text-slate-500">{r.title}</p>
            <p className="mt-2 text-4xl font-extrabold text-brand-700">{counts[i] ?? '—'}</p>
          </Link>
        ))}
        <Link href="/admin/school" className="rounded-3xl bg-brand-600 p-6 text-white shadow-sm transition hover:bg-brand-700">
          <p className="text-sm font-semibold text-white/80">Sozlamalar</p>
          <p className="mt-2 text-xl font-extrabold">Maktab ma’lumotlari va logotip</p>
        </Link>
      </div>
    </div>
  );
}
