'use client';

import { useEffect, useState } from 'react';
import { BellRing, Coffee, Moon, Sunrise, PartyPopper } from 'lucide-react';
import { BELL_SCHEDULE, SCHOOL_DAYS } from '@/lib/site';

const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

/** Toshkent vaqti: daqiqa (kun boshidan) va hafta kuni — foydalanuvchi qaysi vaqt mintaqasida bo'lishidan qat'i nazar */
function tashkentNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const h = Number(get('hour')) % 24;
  return { minutes: h * 60 + Number(get('minute')) + Number(get('second')) / 60, day: days.indexOf(get('weekday')), clock: `${String(h).padStart(2, '0')}:${get('minute')}` };
}

type State =
  | { kind: 'off' } | { kind: 'before'; left: number } | { kind: 'after' }
  | { kind: 'lesson'; index: number; left: number; progress: number }
  | { kind: 'break'; next: number; left: number };

function compute(minutes: number, day: number): State {
  if (!SCHOOL_DAYS.includes(day)) return { kind: 'off' };
  const slots = BELL_SCHEDULE.map((s) => ({ s: toMin(s.start), e: toMin(s.end) }));
  if (minutes < slots[0].s) return { kind: 'before', left: slots[0].s - minutes };
  for (let i = 0; i < slots.length; i++) {
    const { s, e } = slots[i];
    if (minutes >= s && minutes < e) return { kind: 'lesson', index: i, left: e - minutes, progress: (minutes - s) / (e - s) };
    if (i + 1 < slots.length && minutes >= e && minutes < slots[i + 1].s) return { kind: 'break', next: i + 1, left: slots[i + 1].s - minutes };
  }
  return { kind: 'after' };
}

const fmtLeft = (m: number) => {
  const total = Math.ceil(m);
  const h = Math.floor(total / 60); const mm = total % 60;
  return h ? `${h} soat ${mm} daqiqa` : `${mm} daqiqa`;
};

export default function BellSchedule() {
  const [now, setNow] = useState<ReturnType<typeof tashkentNow> | null>(null);
  useEffect(() => {
    const tick = () => setNow(tashkentNow());
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, []);

  const state = now ? compute(now.minutes, now.day) : null;
  const active = state?.kind === 'lesson' ? state.index : state?.kind === 'break' ? state.next : -1;

  let Icon = BellRing; let title = 'Qo‘ng‘iroqlar jadvali'; let sub = '';
  if (state?.kind === 'lesson') { title = `Hozir ${state.index + 1}-dars ketmoqda`; sub = `Qo‘ng‘iroqqacha ${fmtLeft(state.left)}`; }
  if (state?.kind === 'break') { Icon = Coffee; title = 'Tanaffus'; sub = `${state.next + 1}-dars ${fmtLeft(state.left)}dan so‘ng boshlanadi`; }
  if (state?.kind === 'before') { Icon = Sunrise; title = 'Darslar hali boshlanmadi'; sub = `1-dars ${fmtLeft(state.left)}dan so‘ng`; }
  if (state?.kind === 'after') { Icon = Moon; title = 'Bugungi darslar tugadi'; sub = 'Ertaga yana ko‘rishamiz!'; }
  if (state?.kind === 'off') { Icon = PartyPopper; title = 'Bugun dam olish kuni'; sub = 'Yaxshi dam oling!'; }

  return (
    <div className="card relative h-full overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/10 blur-2xl" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ${state?.kind === 'lesson' ? 'animate-pulse' : ''}`}><Icon className="h-7 w-7" /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Jonli jadval</p>
            <h3 className="text-xl font-extrabold">{now ? title : 'Qo‘ng‘iroqlar jadvali'}</h3>
            {sub && <p className="text-sm text-slate-500">{sub}</p>}
          </div>
        </div>
        {now && <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-white font-mono text-sm font-bold tabular-nums" title="Toshkent vaqti">{now.clock}</span>}
      </div>

      {state?.kind === 'lesson' && (
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(state.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Dars davomiyligi">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-lime transition-[width] duration-1000" style={{ width: `${state.progress * 100}%` }} />
        </div>
      )}

      <ol className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BELL_SCHEDULE.map((s, i) => {
          const done = state?.kind === 'after' || (active >= 0 && i < active);
          const cur = i === active;
          return (
            <li key={i} className={`rounded-xl px-3 py-2.5 text-sm transition ${cur ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25' : 'bg-slate-100'} ${done && !cur ? 'opacity-50' : ''}`}>
              <span className={`block text-xs font-bold ${cur ? 'text-white/80' : 'text-slate-500'}`}>{i + 1}-dars</span>
              <span className="font-bold tabular-nums">{s.start} – {s.end}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
