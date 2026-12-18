'use client';
import { toast, requestMessage, showInvalidField } from '@/components/Toasts';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Eye, EyeOff } from 'lucide-react';

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: (v: string) => void; placeholder: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input required type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} className="field w-full pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [passBusy, setPassBusy] = useState(false);

  useEffect(() => {
    fetch('/api/panel/account', { cache: 'no-store' }).then((r) => r.json()).then((d) => setUsername(d?.username || '')).catch(() => {});
  }, []);

  async function send(payload: Record<string, string>) {
    const r = await fetch('/api/panel/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (r?.status === 401) { toast(requestMessage(401, ''), 'error'); router.replace('/admin/login'); return null; }
    return { ok: !!r?.ok, status: r?.status, data: d ?? {} };
  }

  async function relogin() {
    await fetch('/api/panel/auth', { method: 'DELETE' }).catch(() => null);
    setTimeout(() => { router.replace('/admin/login'); router.refresh(); }, 1500);
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPass.length < 8) { toast('Yangi parol kamida 8 belgi bo‘lsin', 'error'); return; }
    if (newPass !== newPass2) { toast('Yangi parollar bir-biriga mos emas', 'error'); return; }
    if (newPass === curPass) { toast('Yangi parol eskisidan farq qilishi kerak', 'error'); return; }
    setPassBusy(true);
    const res = await send({ current_password: curPass, new_password: newPass });
    setPassBusy(false);
    if (!res) return;
    if (!res.ok) { toast(requestMessage(res.status, res.status === 400
      ? 'Joriy parolni tekshiring. Yangi parol taxmin qilish qiyin bo‘lishi kerak.'
      : 'Parolni o‘zgartirib bo‘lmadi. Qayta urinib ko‘ring.'), 'error'); return; }
    setCurPass(''); setNewPass(''); setNewPass2('');
    if (res.data.relogin) { toast('Parol o‘zgartirildi. Yangi parol bilan qayta kiring…'); relogin(); }
    else toast('Parol o‘zgartirildi.');
  }

  return (
    <div className="max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Hisob sozlamalari</h1>
        <p className="mt-1 text-sm text-slate-500">{username ? <>Hozirgi login: <span className="font-bold text-ink">{username}</span></> : 'Parolni o‘zgartirish'}</p>
      </div>

        <form onInvalidCapture={showInvalidField} onSubmit={changePassword} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><KeyRound className="h-5 w-5" /></div>
            <h2 className="font-extrabold">Parolni o‘zgartirish</h2>
          </div>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-slate-600">Joriy parol</span>
            <PasswordInput value={curPass} onChange={setCurPass} placeholder="Joriy parol" autoComplete="current-password" />
          </label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-slate-600">Yangi parol</span>
            <PasswordInput value={newPass} onChange={setNewPass} placeholder="Kamida 8 belgi" autoComplete="new-password" />
          </label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-slate-600">Yangi parolni takrorlang</span>
            <PasswordInput value={newPass2} onChange={setNewPass2} placeholder="Yangi parol" autoComplete="new-password" />
          </label>
          <button disabled={passBusy} className="btn-primary w-full rounded-xl disabled:opacity-60">{passBusy ? 'Saqlanmoqda…' : 'Parolni saqlash'}</button>
        </form>
    </div>
  );
}
