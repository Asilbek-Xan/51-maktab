'use client';
import { toast, requestMessage, showInvalidField } from '@/components/Toasts';

import { useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { formatUzPhone, uzPhoneDigits, UZ_PHONE_DIGITS } from '@/lib/phone';

const empty = { name: '', phone: '', email: '', message: '' };

export default function ContactForm({ id }: { id?: string }) {
  // phone — faqat +998 dan keyingi 9 ta raqam (masalan "901234567")
  const [form, setForm] = useState(empty);
  // Spamdan himoya: botlar to'ldiradigan yashirin maydon va forma ochilgan vaqt
  const [website, setWebsite] = useState('');
  const startedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  const setPhone = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, phone: uzPhoneDigits(e.target.value) });
  const phoneIncomplete = form.phone.length > 0 && form.phone.length < UZ_PHONE_DIGITS;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.phone.length !== UZ_PHONE_DIGITS) {
      toast('Telefon raqamini to‘liq kiriting: +998 XX XXX XX XX', 'error');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const payload = { ...form, phone: `+998 ${formatUzPhone(form.phone)}`, website, elapsed: Date.now() - startedAt.current };
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        toast('Murojaatingiz qabul qilindi. Rahmat!');
        setForm(empty);
        startedAt.current = Date.now();
      } else {
        const data = await res.json().catch(() => null);
        const reason = typeof data?.error === 'string' ? data.error : '';
        if (res.status === 400 && reason.startsWith('Forma juda tez')) {
          toast('Bir necha soniya kutib, murojaatni qayta yuboring.', 'info');
        } else if (res.status === 400) {
          toast('Ism-familiya va telefonni tekshiring. Murojaat kamida 3 belgidan iborat bo‘lsin.', 'error');
        } else {
          toast(requestMessage(res.status, 'Murojaat yuborilmadi. Birozdan so‘ng qayta urinib ko‘ring.'), 'error');
        }
      }
    } catch {
      toast(requestMessage(undefined, ''), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onInvalidCapture={showInvalidField} id={id} onSubmit={submit} className="card relative mx-auto w-full max-w-2xl space-y-4 p-6 sm:p-8">
      {/* Odamlarga ko'rinmaydi; bot to'ldirsa murojaat jim tashlab yuboriladi */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Veb-sayt<input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">Ism-familiya
          <input required maxLength={120} value={form.name} onChange={set('name')} placeholder="Ismingiz" className="field mt-1.5 font-normal" />
        </label>
        <label className="block text-sm font-bold">Telefon
          <span className="relative mt-1.5 block">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[15px] font-normal text-ink">+998</span>
            <input
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={formatUzPhone(form.phone)}
              onChange={setPhone}
              placeholder="90 123 45 67"
              pattern="\d{2} \d{3} \d{2} \d{2}"
              title="9 ta raqam: operator kodi va raqam, masalan 90 123 45 67"
              aria-invalid={phoneIncomplete || undefined}
              className="field pl-[3.75rem] font-normal"
            />
          </span>
        </label>
      </div>
      <label className="block text-sm font-bold">Email (ixtiyoriy)
        <input type="email" value={form.email} onChange={set('email')} placeholder="email@example.com" className="field mt-1.5 font-normal" />
      </label>
      <label className="block text-sm font-bold">Murojaat matni
        <textarea required rows={5} maxLength={3000} value={form.message} onChange={set('message')} placeholder="Murojaatingizni yozing" className="field mt-1.5 resize-y font-normal" />
      </label>
      <button disabled={busy} className="btn-primary w-full rounded-xl disabled:opacity-60">
        <Send className="h-4 w-4" /> {busy ? 'Yuborilmoqda…' : 'Murojaatni yuborish'}
      </button>
    </form>
  );
}
