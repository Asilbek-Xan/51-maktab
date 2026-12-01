'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, User, LockKeyhole, ArrowRight, Loader2 } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const r = await fetch('/api/panel/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (r?.ok) { router.replace('/admin'); router.refresh(); }
    else { setError(r ? d?.error || 'Xatolik yuz berdi' : 'Serverga ulanib bo‘lmadi'); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-5">
      <div>
        <p className="eyebrow">Xodimlar uchun</p>
        <h1 className="title-bar mt-2 text-3xl font-bold tracking-tight">Xush kelibsiz!</h1>
        <p className="mt-5 text-muted">Boshqaruv paneliga kirish uchun login va parolingizni kiriting.</p>
      </div>
      <label className="block text-sm font-bold">Login
        <span className="relative mt-1.5 block">
          <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input required autoFocus value={username} onChange={(e) => setU(e.target.value)} placeholder="Loginingiz" className="field pl-12 font-normal" autoComplete="username" />
        </span>
      </label>
      <label className="block text-sm font-bold">Parol
        <span className="relative mt-1.5 block">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input required type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setP(e.target.value)} placeholder="••••••••" className="field pl-12 pr-12 font-normal" autoComplete="current-password" />
          <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Parolni yashirish' : 'Parolni ko‘rsatish'} title={showPass ? 'Parolni yashirish' : 'Parolni ko‘rsatish'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600">
            {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={busy} className="btn-primary group w-full py-4 shadow-[0_12px_30px_-12px_rgba(0,70,224,.8)] disabled:opacity-60">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Tekshirilmoqda…</> : <>Kirish <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></>}
      </button>
      <p className="text-center text-xs text-slate-400">Faqat maktab xodimlari uchun. Parolni unutgan bo‘lsangiz, administratorga murojaat qiling.</p>
    </form>
  );
}
