/** Yengil, kutubxonasiz grafiklar (server tomonda chiziladi, hover — faqat CSS). */

export type Bar = { label: string; value: number; hint?: string };

/** Vertikal ustunli grafik — bitta seriya, sanalar bo'yicha */
export function ColumnChart({ data, height = 180, unit = '' }: { data: Bar[]; height?: number; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = max <= 4 ? 1 : Math.ceil(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const every = Math.ceil(data.length / 7); // x o'qida ko'pi bilan ~7 ta yozuv
  return (
    <div className="flex gap-3 pt-3">
      <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-slate-400" style={{ height }}>
        {ticks.map((t) => <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>{t}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }}>
          {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(t / top) * 100}%` }} />)}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <div key={i} className="group relative flex h-full flex-1 items-end justify-center">
                <div className="w-full max-w-[28px] rounded-t-[4px] bg-brand-500 transition group-hover:bg-brand-600" style={{ height: d.value ? `${(d.value / top) * 100}%` : 2, opacity: d.value ? 1 : 0.25 }} />
                <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 dark:bg-slate-700 py-1.5 text-xs font-semibold text-white shadow-lg group-hover:block">
                  {d.hint ?? d.label}: <b>{d.value}</b>{unit}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 flex gap-[2px] text-[11px] text-slate-400">
          {data.map((d, i) => <span key={i} className="flex-1 truncate text-center">{i % every === 0 || i === data.length - 1 ? d.label : ''}</span>)}
        </div>
      </div>
    </div>
  );
}

/** Gorizontal chiziqli taqsimot — har qatorda nom, ustun va son */
export function BarList({ data, empty = 'Ma’lumot yo‘q' }: { data: Bar[]; empty?: string }) {
  if (!data.length) return <p className="py-6 text-center text-sm text-slate-400">{empty}</p>;
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-semibold">{d.label}</span>
            <span className="shrink-0 tabular-nums text-slate-500"><b className="text-ink">{d.value}</b> · {Math.round((d.value / total) * 100)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-600 transition-all duration-700 group-hover:bg-lime" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
