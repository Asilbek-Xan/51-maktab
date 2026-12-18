'use client';

import { useState } from 'react';

const colors = ['bg-violet-500', 'bg-teal-500', 'bg-amber-500'];

export default function ActivityChart({ months, series, labels, partial }: {
  months: { key: string; label: string }[];
  series: (number[] | null)[];
  labels: string[];
  partial: boolean;
}) {
  const [selected, select] = useState(months.length - 1);
  const [filter, setFilter] = useState<number | null>(null);
  const visible = series.map((values, i) => filter === null || filter === i ? values : null);
  const max = Math.max(1, ...visible.flatMap(values => values ?? []));
  return <figure className="mt-5">
    <div className="flex flex-wrap gap-2">
      {['Barchasi', ...labels].map((label, i) => {
        const index = i === 0 ? null : i - 1;
        return <button key={label} type="button" aria-pressed={filter === index}
          disabled={index !== null && !series[index]} onClick={() => setFilter(index)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-xs font-bold transition aria-pressed:border-brand-500 aria-pressed:bg-brand-50 aria-pressed:text-brand-700 disabled:opacity-50">
          {index !== null && <span className={`h-2 w-2 rounded-full ${colors[index]}`} />}{label}
        </button>;
      })}
    </div>
    <div className="mt-5 grid grid-cols-6 gap-1">
      {months.map((month, i) => (
        <button key={month.key} type="button" aria-pressed={selected === i} onClick={() => select(i)}
          aria-label={[month.label, ...visible.map((values, j) => values && labels[j] + ' ' + values[i])].filter(Boolean).join(', ')}
          className="min-w-0 rounded-xl px-1 py-2 text-xs font-bold transition hover:bg-slate-50 aria-pressed:bg-brand-50 aria-pressed:text-brand-700">
          <span className="mb-2 flex h-32 items-end justify-center gap-0.5 border-b border-slate-200 sm:gap-1">
            {visible.map((values, j) => values && (
              <span key={j} className={`w-full max-w-5 rounded-t-md transition-[height] duration-500 ${colors[j]}`}
                style={{ height: values[i] ? Math.max(2, values[i] / max * 100) + '%' : 0 }} />
            ))}
          </span>
          {month.label}
        </button>
      ))}
    </div>
    <div aria-live="polite" className="mt-4 rounded-2xl bg-slate-50 p-4">
      <p className="text-sm font-bold">{months[selected].label} {selected === months.length - 1 && '· oy davom etmoqda'}</p>
      {series.map((values, i) => {
        if (filter !== null && filter !== i) return null;
        const diff = values && selected > 0 ? values[selected] - values[selected - 1] : null;
        return <div key={i} className="mt-2 flex flex-wrap items-center gap-2 text-sm tabular-nums">
          <span className={`h-2 w-2 rounded-full ${colors[i]}`} />{labels[i]}
          <strong className="ml-auto">{values?.[selected] ?? 'Yuklanmadi'}</strong>
          {diff !== null && <span className="w-14 text-right text-xs font-semibold text-slate-600">{diff > 0 ? '+' : ''}{diff}</span>}
        </div>;
      })}
      {selected > 0 && <p className="mt-3 text-xs text-slate-500">Oxirgi ustun {months[selected - 1].label} oyiga nisbatan farqni ko‘rsatadi.</p>}
    </div>
    {partial && <figcaption className="mt-3 text-xs text-slate-500">Ba’zi bo‘limlarda faqat yuklangan yozuvlar hisoblandi.</figcaption>}
  </figure>;
}
