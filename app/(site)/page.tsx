import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, Laptop2, Palette, Trophy, UserRound, Medal, GraduationCap, Newspaper, Users, Quote } from 'lucide-react';
import Reveal from '@/components/Reveal';
import CountUp from '@/components/CountUp';
import BellSchedule from '@/components/BellSchedule';
import Marquee from '@/components/Marquee';
import HeroSlider, { type HeroSlide } from '@/components/HeroSlider';
import NewsCard from '@/components/NewsCard';
import ContactForm from '@/components/ContactForm';
import SchoolMap from '@/components/SchoolMap';
import { safeGet, HomeData, mediaUrl, dateLabel, Paginated } from '@/lib/api';
import JsonLd from '@/components/JsonLd';
import { absoluteSiteUrl, SITE_URL, SITE_NAME, OG_IMAGE, PROVERBS } from '@/lib/site';
import EmptyState from '@/components/EmptyState';
import SectionHead from '@/components/SectionHead';
import type { Metadata } from 'next';

export const revalidate = 60;

export const metadata: Metadata = {
  ...(SITE_URL ? {
    alternates: { canonical: absoluteSiteUrl('/') },
    openGraph: {
      type: 'website', locale: 'uz_UZ', siteName: SITE_NAME, url: absoluteSiteUrl('/'),
      title: '51-sonli maktab | Muzrabot tumani, Surxondaryo viloyati',
      description: "Surxondaryo viloyati Muzrabot tumani 51-sonli umumiy o'rta ta'lim maktabining rasmiy axborot portali.",
      images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    },
  } : {}),
};

const directions = [
  { icon: BookOpen, title: 'Chuqurlashtirilgan fanlar', text: 'Aniq fanlar va ona tilidan qo‘shimcha mashg‘ulotlar, olimpiadalarga tayyorgarlik.' },
  { icon: Laptop2, title: 'Raqamli sinfxonalar', text: 'Kompyuter xonasi va interaktiv darsliklar orqali raqamli savodxonlik.' },
  { icon: Trophy, title: 'Sport va sog‘lom turmush', text: 'Sport to‘garaklari va tuman musobaqalarida faol ishtirok.' },
  { icon: Palette, title: 'San’at va to‘garaklar', text: 'Qo‘shiq, raqs va amaliy san’at orqali iste’dodni ochish.' },
];

/** Banner havolasi faqat sayt ichidagi yo'l (/aloqa) yoki https:// bo'lsin — noto'g'ri qiymat (masalan "C:/...") tugmani buzmasin */
function safeLink(url?: string | null) {
  const u = (url || '').trim();
  return /^\/(?!\/)/.test(u) || /^https?:\/\//i.test(u) ? u : '/aloqa';
}

/** Bugungi maqol — Toshkent sanasi bo'yicha har kuni navbatdagisi */
function proverbOfTheDay() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(new Date());
  const day = Math.floor(Date.parse(today) / 86_400_000);
  return PROVERBS[day % PROVERBS.length];
}

export default async function HomePage() {
  const [data, achievementsPage, newsPage] = await Promise.all([
    safeGet<HomeData>('/home/'),
    safeGet<Paginated<unknown>>('/achievements/?page_size=1'),
    safeGet<Paginated<unknown>>('/news/?page_size=1'),
  ]);
  const stats = [
    { Icon: Users, value: data?.teachers_count ?? null, suffix: '', label: 'Pedagog xodimlar', tone: 'from-brand-500 to-sky-400' },
    { Icon: Trophy, value: achievementsPage?.count ?? null, suffix: '+', label: 'O‘quvchilar yutuqlari', tone: 'from-amber-400 to-yellow-300' },
    { Icon: Newspaper, value: newsPage?.count ?? null, suffix: '', label: 'Yangilik va e’lonlar', tone: 'from-emerald-500 to-teal-400' },
    { Icon: GraduationCap, value: 11, suffix: '', label: 'Sinf bosqichi (1–11)', tone: 'from-fuchsia-500 to-pink-400' },
  ].filter((s) => s.value != null && s.value > 0) as { Icon: typeof Users; value: number; suffix: string; label: string; tone: string }[];
  const school = data?.school;
  const news = data?.news ?? [];
  const achievements = data?.achievements ?? [];
  const fallbackText = school?.intro_text || school?.description || '';
  const banners = data?.banners ?? [];
  const slides: HeroSlide[] = (banners.length ? banners : [null]).map((b) => ({
    title: b?.title || undefined,
    text: b?.subtitle || fallbackText,
    image: mediaUrl(b?.image),
    href: safeLink(b?.link_url),
    button: b?.button_text || 'Murojaat yuborish',
  }));
  const [first, ...rest] = news;

  return (
    <div>
      {absoluteSiteUrl('/') && <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: 'Bosh sahifa', item: absoluteSiteUrl('/') }] }} />}
      {/* Hero */}
      <HeroSlider slides={slides} heading={school?.welcome_text?.trim() || undefined} district={school?.district || 'Muzrabot tumani, Surxondaryo viloyati'} workingHours={school?.working_hours || undefined} teachersCount={data?.teachers_count} />

      {/* Raqamlarda maktab */}
      {stats.length > 0 && (
        <section className="relative z-10 mx-auto -mt-24 max-w-7xl px-4 sm:px-6" aria-label="Raqamlarda maktab">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((s, k) => (
              <div key={s.label} className="card group relative flex h-full flex-col items-start gap-3 overflow-hidden p-5 sm:flex-row sm:items-center sm:gap-4 transition duration-300 hover:-translate-y-1 sm:p-6" style={{ animation: `fade-up .5s ease-out ${k * 0.08}s both` }}>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-[0_12px_24px_-10px_rgba(0,70,224,.8)] transition group-hover:bg-lime group-hover:text-brand-900"><s.Icon className="h-5 w-5" /></div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold tracking-tight sm:text-3xl"><CountUp value={s.value} suffix={s.suffix} /></p>
                  <p className="mt-0.5 text-sm text-muted">{s.label}</p>
                </div>
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-10 h-24 w-24 rounded-full bg-brand-100 opacity-60 blur-2xl" />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className={stats.length > 0 ? 'pt-6' : 'pt-4'}><Marquee /></div>

      {/* Directions */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <SectionHead className="mb-12" eyebrow="Bizning yondashuvimiz" title="Ta’lim yo‘nalishlari" text="1-sinfdan 11-sinfgacha mustahkam umumta’lim bazasi va har tomonlama rivojlanish." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {directions.map((d, k) => (
            <Reveal key={d.title} delay={k * 90}>
              <div className="card group relative h-full overflow-hidden p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-600">
                <span className="absolute right-5 top-5 font-mono text-sm font-bold text-brand-200">0{k + 1}</span>
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition duration-300 group-hover:bg-brand-600 group-hover:text-white"><d.icon className="h-6 w-6" /></div>
                <h3 className="text-lg font-bold">{d.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{d.text}</p>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-lime transition duration-300 group-hover:scale-x-100" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Jonli qo'ng'iroq jadvali + kun maqoli */}
      <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Reveal><BellSchedule /></Reveal>
          <Reveal delay={120} className="h-full">
            <figure className="banner-blue flex h-full min-h-[16rem] flex-col justify-between overflow-hidden rounded-card p-6 text-white sm:p-8">
              <Quote className="h-10 w-10 text-lime" />
              <blockquote className="mt-4 text-2xl font-bold leading-snug sm:text-3xl">{proverbOfTheDay()}</blockquote>
              <figcaption className="mt-6 font-mono text-[11px] font-bold uppercase tracking-[.2em] text-lime">Kun maqoli · xalq donoligi</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* About + director */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="relative overflow-hidden rounded-xl bg-brand-50">
            <span aria-hidden="true" className="absolute left-0 top-0 z-10 h-10 w-10 border-l-4 border-t-4 border-lime" />
            {mediaUrl(school?.director_photo)
              ? <Image src={mediaUrl(school?.director_photo)!} alt={school?.director_name ? `Maktab direktori ${school.director_name}` : '51-sonli maktab direktori'} loading="lazy" width={800} height={1000} sizes="(max-width: 1024px) 100vw, 40vw" className="aspect-[4/5] max-h-[34rem] w-full object-cover object-top" />
              : <div className="flex aspect-[4/5] max-h-[34rem] items-center justify-center text-brand-300"><UserRound className="h-24 w-24" /></div>}
          </div>
          <div className="space-y-4">
            <SectionHead eyebrow="Direktor so‘zi" title="Ishonch va bilimga qurilgan maktab" />
            <p className="line-clamp-5 pt-2 leading-relaxed text-muted">{school?.director_message || school?.description || 'Bizning maqsadimiz — har bir o‘quvchi qobiliyatini to‘liq namoyon eta oladigan zamonaviy muhit yaratish.'}</p>
            <p className="border-l-4 border-lime pl-3 font-bold">{school?.director_name || 'Maktab direktori'} <span className="block font-mono text-[11px] font-bold uppercase tracking-[.16em] text-muted">Maktab direktori</span></p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/biz-haqimizda" className="btn-primary">Maktab haqida <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/rahbariyat" className="btn-outline">Rahbariyat</Link>
            </div>
          </div>
        </div>
      </section>

      {/* News */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <SectionHead className="mb-12" eyebrow="Yangiliklar" title="Maktab hayoti yangiliklari" text="Voqealar, yutuqlar va e’lonlar — bir joyda." />
        {!data ? (
          <EmptyState kind="error" />
        ) : news.length === 0 ? (
          <EmptyState title="Yangiliklar yo‘q" text="Hozircha yangilik yoki e’lon kiritilmagan." />
        ) : (
          <>
            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              <Link href={`/yangiliklar/${first.slug}`} className="card group relative block min-h-[22rem] overflow-hidden">
                {mediaUrl(first.image) && <Image src={mediaUrl(first.image)!} alt={first.title} loading="lazy" width={1200} height={800} sizes="(max-width: 1024px) 100vw, 60vw" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
                <div className="absolute inset-0 bg-gradient-to-t from-brand-900/85 via-brand-900/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 space-y-2 p-6 text-white">
                  <span className="badge-lime">{first.kind_label}</span>
                  <h3 className="text-2xl font-bold leading-snug">{first.title}</h3>
                  <p className="text-sm text-white/70">{dateLabel(first.published_at)}</p>
                </div>
              </Link>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">{rest.slice(0, 2).map((n) => <NewsCard key={n.id} item={n} />)}</div>
            </div>
            {rest.length > 2 && <div className={`mt-5 grid gap-5 ${rest.length - 2 === 1 ? '' : rest.length - 2 === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>{rest.slice(2, 5).map((n) => <NewsCard key={n.id} item={n} />)}</div>}
          </>
        )}
        <div className="mt-8 text-center"><Link href="/yangiliklar" className="btn-primary">Barcha yangiliklar <ArrowRight className="h-4 w-4" /></Link></div>
      </section>

      {/* Achievements */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <SectionHead className="mb-12" eyebrow="Faxrimiz" title="O‘quvchilar yutuqlari" />
          {!data ? <EmptyState kind="error" /> : achievements.length === 0 ? <EmptyState icon={Trophy} title="Yutuqlar yo‘q" text="Hozircha o‘quvchilar yutuqlari kiritilmagan." /> : (<>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.slice(0, 6).map((a) => (
              <Link key={a.id} href="/yutuqlar" className="card group flex gap-4 p-4 transition hover:-translate-y-0.5">
                {mediaUrl(a.image)
                  ? <Image src={mediaUrl(a.image)!} alt={`${a.student_name} — ${a.title}`} loading="lazy" width={80} height={80} sizes="80px" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                  : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-lime/30 text-brand-700"><Medal className="h-7 w-7" /></div>}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-brand-700">{a.level_label}{a.place ? ` · ${a.place}-o‘rin` : ''}</p>
                  <h3 className="mt-1 line-clamp-2 font-extrabold leading-snug">{a.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{a.student_name}{a.grade ? ` · ${a.grade}` : ''}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-8 text-center"><Link href="/yutuqlar" className="btn-primary">Barcha yutuqlar <ArrowRight className="h-4 w-4" /></Link></div>
          </>)}
        </section>

      {/* Appeal */}
      <section id="murojaat" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6">
        <SectionHead className="mb-12" eyebrow="Aloqa" title="Direktorga murojaat" text="Formani to‘ldiring — maktab ma’muriyati siz bilan bog‘lanadi." />
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          <SchoolMap school={school} showContacts className="h-full" />
          <ContactForm className="h-full" />
        </div>
      </section>
    </div>
  );
}
