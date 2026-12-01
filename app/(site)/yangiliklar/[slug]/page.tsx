import { cache } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { safeGet, apiGet, mediaUrl, dateLabel, NewsItem, Paginated } from '@/lib/api';
import JsonLd from '@/components/JsonLd';
import NewsCard from '@/components/NewsCard';
import EmptyState from '@/components/EmptyState';
import { absoluteSiteUrl, SITE_URL } from '@/lib/site';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

/**
 * Avval alohida endpoint, bo'lmasa ro'yxatdan topamiz (keshlangan).
 * `cache` — generateMetadata va sahifa bitta so'rovda API'ga ikki marta urmasin.
 */
const getNewsItem = cache(async (slug: string): Promise<NewsItem | null> => {
  try {
    const item = await apiGet<NewsItem>(`/news/${encodeURIComponent(slug)}/`);
    if (item?.title) return item;
  } catch { /* ro'yxatdan qidiramiz */ }
  for (let page = 1; page <= 20; page++) {
    const list = await safeGet<Paginated<NewsItem>>(`/news/?page=${page}&page_size=100`);
    const found = list?.results.find((n) => n.slug === slug);
    if (found) return found;
    if (!list?.next) break;
  }
  return null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getNewsItem((await params).slug);
  if (!item) return { title: 'Yangilik topilmadi', robots: { index: false, follow: true } };

  const description = (item.summary || item.content || item.title).replace(/\s+/g, ' ').trim().slice(0, 160);
  const url = `/yangiliklar/${item.slug}`;
  const image = mediaUrl(item.image);
  return {
    title: item.title,
    description,
    ...(SITE_URL ? { alternates: { canonical: absoluteSiteUrl(url) } } : {}),
    openGraph: {
      type: 'article',
      ...(absoluteSiteUrl(url) ? { url: absoluteSiteUrl(url) } : {}),
      ...(SITE_URL ? { siteName: '51-sonli maktab', locale: 'uz_UZ' } : {}),
      title: item.title,
      description,
      ...(image ? { images: [{ url: image }] } : SITE_URL ? { images: [{ url: absoluteSiteUrl('/og-image.png')! }] } : {}),
      ...(item.published_at ? { publishedTime: item.published_at } : {}),
    },
    twitter: { card: image || SITE_URL ? 'summary_large_image' : 'summary', title: item.title, description, ...(image ? { images: [image] } : SITE_URL ? { images: [absoluteSiteUrl('/og-image.png')!] } : {}) },
  };
}

export default async function NewsDetail({ params }: Props) {
  const item = await getNewsItem((await params).slug);
  if (!item) notFound();
  const img = mediaUrl(item.image);
  const latest = await safeGet<Paginated<NewsItem>>('/news/?page_size=7');
  const others = (latest?.results ?? []).filter((n) => n.slug !== item.slug);
  // Avval shu turdagi (yangilik / e'lon), keyin qolganlari
  const related = [...others.filter((n) => n.kind === item.kind), ...others.filter((n) => n.kind !== item.kind)].slice(0, 3);

  return (
    <>
    <div className="banner-blue h-56" aria-hidden="true" />
    <article className="relative mx-auto -mt-48 max-w-3xl px-4 pb-10 pt-8 sm:px-6">
      <Link href="/yangiliklar" className="mb-6 inline-flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-[.14em] text-white transition hover:text-lime"><ArrowLeft className="h-4 w-4" /> Barcha yangiliklar</Link>
      {absoluteSiteUrl(`/yangiliklar/${item.slug}`) && <JsonLd data={[
        { "@context": "https://schema.org", "@type": "NewsArticle", headline: item.title, description: (item.summary || item.content || item.title).replace(/\s+/g, ' ').trim().slice(0, 300), ...(item.published_at ? { datePublished: item.published_at, dateModified: item.published_at } : {}), inLanguage: 'uz', ...(img ? { image: img } : SITE_URL ? { image: absoluteSiteUrl('/og-image.png') } : {}), mainEntityOfPage: absoluteSiteUrl(`/yangiliklar/${item.slug}`), author: { "@type": "Organization", name: '51-sonli maktab' }, publisher: { "@type": "Organization", name: '51-sonli maktab', url: absoluteSiteUrl('/') } },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [ { "@type": "ListItem", position: 1, name: 'Bosh sahifa', item: absoluteSiteUrl('/') }, { "@type": "ListItem", position: 2, name: 'Yangiliklar', item: absoluteSiteUrl('/yangiliklar') }, { "@type": "ListItem", position: 3, name: item.title, item: absoluteSiteUrl(`/yangiliklar/${item.slug}`) } ] },
      ]} />}
      <div className="card overflow-hidden">
        {img && <Image src={img} alt={item.title} width={1200} height={675} sizes="(max-width: 768px) 100vw, 768px" className="max-h-[26rem] w-full object-cover" />}
        <div className="space-y-4 p-6 sm:p-10">
          <p className="eyebrow">{item.kind_label}{item.published_at ? ` · ${dateLabel(item.published_at)}` : ''}</p>
          <h1 className="title-bar text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{item.title}</h1>
          {item.summary && <p className="text-lg leading-relaxed text-slate-600">{item.summary}</p>}
          {item.content && <div className="whitespace-pre-line leading-relaxed text-slate-700">{item.content}</div>}
          {!item.summary && !item.content && <EmptyState compact title="Matn yo‘q" text="Bu yangilik uchun batafsil matn kiritilmagan." />}
        </div>
      </div>
    </article>
    {related.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <h2 className="title-bar mb-8 text-2xl font-bold tracking-tight sm:text-3xl">Boshqa yangiliklar</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((n) => <NewsCard key={n.id} item={n} />)}</div>
      </section>
    )}
    </>
  );
}
