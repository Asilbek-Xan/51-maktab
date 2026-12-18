'use client';
import { toast, requestMessage, showInvalidField } from '@/components/Toasts';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, LoaderCircle, MapPin, School, UserRound } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

export default function LoginPage() {
  const router = useRouter();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const r = await fetch('/api/panel/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }).catch(() => null);
    if (r?.ok) {
      toast('Admin panelga xush kelibsiz!');
      router.replace('/admin'); router.refresh();
    } else {
      toast(r?.status === 401 ? 'Login yoki parol noto‘g‘ri. Qayta tekshiring.'
        : requestMessage(r?.status, 'Hozir panelga kirib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.'), 'error');
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.13),transparent_62%)] px-3 py-5 sm:px-6 sm:py-10">
      <div className="grid w-full max-w-[68rem] gap-1 overflow-hidden rounded-4xl border border-ink/5 bg-white p-2 shadow-[0_26px_70px_-35px_rgba(15,38,82,.38)] lg:grid-cols-[1.05fr_1fr]">
        <div className="relative isolate flex min-h-44 flex-col justify-between overflow-hidden rounded-[1.55rem] bg-brand-950 p-5 text-white sm:min-h-56 sm:p-7 lg:min-h-[37rem] lg:p-9">
          <Image src="/admin-school.svg" alt="" fill unoptimized priority sizes="(min-width: 1136px) 550px, (min-width: 1024px) 50vw, 100vw" className="-z-20 object-cover object-[50%_46%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(155deg,rgba(13,30,57,0.72),transparent_54%),linear-gradient(to_top,rgba(8,20,41,0.98),rgba(10,27,58,0.06)_60%)]" />
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/30 bg-white/15 backdrop-blur-sm sm:h-12 sm:w-12">
            <School aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          <div className="mt-10">
            <div aria-hidden="true" className="mb-3 h-1 w-10 rounded-full bg-yellow-300 sm:mb-5" />
            <p className="max-w-sm text-2xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">51-sonli maktab</p>
            <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-white/90 sm:mt-3 sm:text-sm"><MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-yellow-300" />Muzrabot tumani, Surxondaryo</p>
          </div>
        </div>

        <div className="flex flex-col px-5 pb-7 pt-4 sm:px-10 sm:pb-10 lg:px-12 lg:pt-7">
          <div className="flex items-center justify-between gap-2">
            <Link href="/" className="inline-flex items-center gap-2 rounded-lg text-sm font-bold text-slate-600 transition hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Saytga qaytish
            </Link>
            <ThemeToggle />
          </div>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pt-6 lg:py-10">
            <div className="mb-7">
              <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">Boshqaruv paneliga kirish</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">Maktab xodimlari uchun</p>
            </div>

            <form onInvalidCapture={showInvalidField} onSubmit={submit} aria-busy={busy} className="space-y-4">
              <div>
                <label htmlFor="admin-username" className="mb-1.5 block text-sm font-bold">Login</label>
                <div className="relative">
                  <UserRound aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input id="admin-username" name="username" required value={username} onChange={(e) => setU(e.target.value)} className="field h-[3.25rem] pl-11" autoComplete="username" autoCapitalize="none" spellCheck={false} />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-sm font-bold">Parol</label>
                <div className="relative">
                  <KeyRound aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input id="admin-password" name="password" required type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setP(e.target.value)} className="field h-[3.25rem] pl-11 pr-12" autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPass((value) => !value)} aria-label={showPass ? 'Parolni yashirish' : 'Parolni ko‘rsatish'} className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500">
                    {showPass ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                  </button>
                </div>
              </div>


              <button type="submit" disabled={busy} className="btn-primary relative mt-1 h-[3.25rem] w-full rounded-xl px-12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60">
                {busy ? 'Tekshirilmoqda…' : 'Kirish'}
                {busy ? <LoaderCircle aria-hidden="true" className="absolute right-4 h-5 w-5 animate-spin" /> : <ArrowRight aria-hidden="true" className="absolute right-4 h-5 w-5" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
