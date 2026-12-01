import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Newspaper, MessageSquare, Trophy, GraduationCap } from 'lucide-react';
import LoginForm from '@/components/admin/LoginForm';
import ThemeToggle from '@/components/ThemeToggle';
import { safeGet, mediaUrl, HomeData } from '@/lib/api';

export const revalidate = 300;

export default async function LoginPage() {
  // Chap tomondagi rasm — saytdagi bannerlardan (bo'lmasa gradient va bezak)
  const home = await safeGet<HomeData>('/home/');
  const photo = mediaUrl(home?.banners.find((b) => b.image)?.image) ?? mediaUrl(home?.school.director_photo);
  const logo = mediaUrl(home?.school.logo);
  const name = home?.school.short_name || home?.school.name || '51-sonli maktab';

  const chips = [
    { Icon: Newspaper, text: 'Yangiliklar', cls: 'left-[8%] top-[22%] animate-float' },
    { Icon: MessageSquare, text: 'Murojaatlar', cls: 'right-[10%] top-[38%] animate-float-slow' },
    { Icon: Trophy, text: 'Yutuqlar', cls: 'left-[14%] top-[52%] animate-float-slow' },
  ];

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* Chap: rasm */}
      <section className="relative hidden overflow-hidden bg-brand-600 lg:block">
        {photo && <Image src={photo} alt="" fill priority sizes="55vw" className="object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/95 via-brand-700/85 to-brand-900/95" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.18)_1.2px,transparent_1.3px)] [background-size:26px_26px] [mask-image:linear-gradient(90deg,transparent,black_70%)]" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-4 select-none font-mono text-[16rem] font-bold leading-none text-white/[.06]">51</span>

        {chips.map(({ Icon, text, cls }) => (
          <div key={text} className={`absolute ${cls} flex items-center gap-2 rounded-lg border-l-4 border-lime bg-white px-4 py-2.5 text-sm font-semibold text-brand-900 shadow-[0_24px_50px_-20px_rgba(2,11,58,.55)]`}>
            <Icon className="h-4 w-4 text-brand-600" /> {text}
          </div>
        ))}

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            {logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logo} alt="" className="h-12 w-12 rounded-xl bg-[#fff] object-contain p-1" />
              : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15"><GraduationCap className="h-6 w-6" /></span>}
            <span className="text-lg font-bold">{name}</span>
          </div>
          <div className="max-w-md space-y-4">
            <p className="font-mono text-[12px] font-bold uppercase tracking-[.3em] text-lime">Boshqaruv paneli</p>
            <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">Maktab hayotini <span className="text-lime">bir joydan</span> boshqaring</h2>
            <p className="text-lg leading-relaxed text-white/80">Yangiliklar, yutuqlar, xodimlar va murojaatlar — hammasi qulay va tezkor panelda.</p>
          </div>
        </div>
      </section>

      {/* O'ng: login */}
      <section className="relative flex flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Saytga qaytish</Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <LoginForm />
        </div>
        <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} {name}</p>
      </section>
    </main>
  );
}
