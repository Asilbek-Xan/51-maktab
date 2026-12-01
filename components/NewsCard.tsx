import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Pin } from 'lucide-react';
import { dateLabel, mediaUrl, NewsItem } from '@/lib/api';

export default function NewsCard({ item }: { item: NewsItem }) {
  const img = mediaUrl(item.thumbnail || item.image);
  return (
    <Link href={`/yangiliklar/${item.slug}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5">
      <div className="aspect-[16/10] overflow-hidden bg-brand-50">
        {img && <Image src={img} alt={item.title} loading="lazy" width={640} height={400} sizes="(max-width: 1024px) 100vw, 33vw" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-[.1em]">
          <span className="rounded-sm bg-brand-50 px-2.5 py-1 text-brand-700">{item.kind_label}</span>
          {item.is_pinned && <span className="flex items-center gap-1 rounded-sm bg-lime px-2.5 py-1 text-brand-900"><Pin className="h-3 w-3" /> Muhim</span>}
        </div>
        <h3 className="text-lg font-bold leading-snug transition group-hover:text-brand-600">{item.title}</h3>
        {item.summary && <p className="line-clamp-2 text-sm leading-relaxed text-muted">{item.summary}</p>}
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="text-slate-400">{dateLabel(item.published_at)}</span>
          <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[.1em] text-brand-600">Batafsil <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
        </div>
      </div>
    </Link>
  );
}
