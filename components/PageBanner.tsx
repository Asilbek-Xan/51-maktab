import Link from 'next/link';

export default function PageBanner({ title, text, crumb }: { title: string; text?: string; crumb: string }) {
  return (
    <section className="banner-blue overflow-hidden text-white">
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 right-4 select-none font-mono text-[12rem] font-bold leading-none text-white/[.06]">51</span>
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
        <p className="font-mono text-[12px] font-bold uppercase tracking-[.24em] text-white/70">
          <Link href="/" className="transition hover:text-lime">Bosh sahifa</Link> <span className="text-lime">/</span> {crumb}
        </p>
        <h1 className="title-bar mt-5 text-4xl font-bold sm:text-[3.4rem] sm:leading-[1.08]">{title}</h1>
        {text && <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">{text}</p>}
      </div>
    </section>
  );
}
