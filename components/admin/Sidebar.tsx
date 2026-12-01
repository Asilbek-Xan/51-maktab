'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Newspaper, Users, Trophy, Image as ImageIcon, MessageSquare, School, KeyRound, LogOut, ExternalLink, Menu, X, Bell } from 'lucide-react';
import { useNewMessages } from './useNewMessages';
import { isIosBrowserTab, removePushSubscription } from './pushClient';
import ThemeToggle from '../ThemeToggle';
import { GraduationCap } from 'lucide-react';

const items = [
  { href: '/admin', label: 'Bosh panel', Icon: LayoutDashboard },
  { href: '/admin/news', label: 'Yangiliklar', Icon: Newspaper },
  { href: '/admin/messages', label: 'Murojaatlar', Icon: MessageSquare },
  { href: '/admin/teachers', label: 'Xodimlar', Icon: Users },
  { href: '/admin/achievements', label: 'Yutuqlar', Icon: Trophy },
  { href: '/admin/banners', label: 'Bannerlar', Icon: ImageIcon },
  { href: '/admin/school', label: 'Maktab ma’lumoti', Icon: School },
  { href: '/admin/account', label: 'Hisob (parol)', Icon: KeyRound },
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { unread, permission, push, enableNotifications } = useNewMessages(path.startsWith('/admin/messages'));
  const [iosTab, setIosTab] = useState(false);
  useEffect(() => setIosTab(isIosBrowserTab()), []);

  async function logout() {
    await removePushSubscription(); // chiqqan qurilmaga murojaat bildirishnomasi kelmasin
    await fetch('/api/panel/auth', { method: 'DELETE' });
    router.replace('/admin/login'); router.refresh();
  }

  const nav = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <div className="flex items-center gap-3 px-2 pb-5 pt-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-lime text-brand-900"><GraduationCap className="h-5 w-5" /></span>
        <span className="leading-tight"><span className="block font-bold text-white">51-maktab</span><span className="block font-mono text-[10px] uppercase tracking-[.18em] text-lime">Boshqaruv paneli</span></span>
      </div>
      {items.map(({ href, label, Icon }) => {
        const active = href === '/admin' ? path === '/admin' : path.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? 'bg-lime font-semibold text-brand-900' : 'text-white/70 hover:bg-white/[.07] hover:text-white'}`}>
            <Icon className="h-[18px] w-[18px]" /> {label}
            {href === '/admin/messages' && unread > 0 && <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span>}
          </Link>
        );
      })}
      <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
        {iosTab && permission !== 'granted' && <p className="px-3 py-2 text-xs text-white/60">iPhone’da bildirishnoma uchun: Safari’da <b>Ulashish → Bosh ekranga qo‘shish</b>, so‘ng panelni o‘sha belgidan oching.</p>}
        {permission === 'default' && !iosTab && <button onClick={enableNotifications} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-lime hover:bg-white/[.07]"><Bell className="h-[18px] w-[18px]" /> Bildirishnomani yoqish</button>}
        {permission === 'granted' && push === 'on' && <p className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-lime"><Bell className="h-4 w-4" /> Bildirishnoma yoqilgan — sayt yopiq bo‘lsa ham keladi</p>}
        {permission === 'granted' && push === 'server-off' && <p className="px-3 py-2 text-xs text-white/50">Bildirishnoma faqat panel ochiq turganda keladi (serverda push sozlanmagan).</p>}
        {permission === 'denied' && <p className="px-3 py-2 text-xs text-white/50">Bildirishnoma brauzerda bloklangan — sayt sozlamalaridan ruxsat bering.</p>}
        <ThemeToggle withLabel className="w-full rounded-lg px-1.5 py-1 text-white/70 [&>span:first-child]:border-white/20" />
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/[.07] hover:text-white"><ExternalLink className="h-[18px] w-[18px]" /> Saytni ko‘rish</a>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/15"><LogOut className="h-[18px] w-[18px]" /> Chiqish</button>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between bg-brand-900 px-4 py-3 text-white lg:hidden">
        <span className="flex items-center gap-2 font-bold"><span className="h-2 w-2 rotate-45 bg-lime" />51-maktab panel{unread > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span>}</span>
        <button onClick={() => setOpen(!open)} aria-label="Menyu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && <div className="fixed inset-x-0 bottom-0 top-[53px] z-20 bg-brand-900 lg:hidden">{nav}</div>}
      <aside className="banner-navy sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{nav}</aside>
    </>
  );
}
