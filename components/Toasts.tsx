'use client';

import { type CSSProperties, useState, useSyncExternalStore } from 'react';
import { Check, CircleAlert, Info, X } from 'lucide-react';

const icons = { success: Check, error: CircleAlert, info: Info };
type Kind = keyof typeof icons;
type Notice = { id: number; text: string; kind: Kind; duration: number };

let nextId = 0;
const empty: Notice[] = [];
let queue = empty;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function update(items: Notice[]) {
  queue = items;
  listeners.forEach(listener => listener());
}

export function toast(text: string, kind: Kind = 'success', duration = kind === 'success' ? 4000 : 6000) {
  if (typeof window === 'undefined' || !text) return;
  if (queue.some(item => item.text === text && item.kind === kind)) return;
  update([...queue, { id: ++nextId, text, kind, duration }]);
}

export function requestMessage(status: number | undefined, fallback: string) {
  if (!status) return 'Aloqa uzildi. Internetga ulanishni tekshirib, qayta urinib ko‘ring.';
  if (status === 401) return 'Kirish vaqti tugadi. Qayta kiring.';
  if (status === 403) return 'Bu amal uchun ruxsatingiz yetarli emas.';
  if (status === 413) return 'Fayl juda katta. 4 MB gacha fayl tanlang.';
  if (status === 429) return 'Urinishlar soni oshib ketdi. Birozdan so‘ng qayta urinib ko‘ring.';
  return fallback;
}

// Browsers emit one invalid event per field. Only report and focus the first.
export function showInvalidField(event: React.FormEvent<HTMLFormElement>) {
  const field = event.target;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
  event.preventDefault();
  if (field !== event.currentTarget.querySelector('input:invalid, select:invalid, textarea:invalid')) return;
  field.focus();
  const label = field.labels?.[0]?.firstChild?.textContent?.replace(/\s*\*$/, '').trim();
  let message = label ? `«${label}» maydonini tekshiring.` : 'Belgilangan maydonni tekshiring.';
  if (field.type === 'email') message = 'Elektron pochta manzilini to‘g‘ri kiriting.';
  else if (field.type === 'tel') message = 'Telefon raqamini to‘liq kiriting: +998 XX XXX XX XX';
  else if (field.type === 'file') message = 'Davom etish uchun fayl tanlang.';
  else if (field.validity.valueMissing) message = label ? `«${label}» maydonini to‘ldiring.` : 'Majburiy maydonni to‘ldiring.';
  toast(message, 'error');
}

function ToastCard({ item }: { item: Notice }) {
  const [closing, setClosing] = useState(false);
  const Icon = icons[item.kind];
  return (
    <div className="notice" data-kind={item.kind} data-closing={closing}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && event.animationName === 'notice-out') {
          update(queue.filter(entry => entry.id !== item.id));
        }
      }}>
      <span className="notice-icon"><Icon size={19} strokeWidth={2.5} aria-hidden /></span>
      <p className="min-w-0 flex-1 text-sm font-semibold leading-5" role={item.kind === 'error' ? 'alert' : 'status'}>{item.text}</p>
      <button type="button" aria-label="Xabarni yopish" onClick={() => setClosing(true)}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full opacity-70 hover:bg-slate-100 hover:opacity-100 focus-visible:outline-2">
        <X size={18} aria-hidden />
      </button>
      <span aria-hidden className="notice-time" style={{ '--reading-time': item.duration + 'ms' } as CSSProperties}
        onAnimationEnd={() => setClosing(true)} />
    </div>
  );
}

export default function Toasts() {
  const items = useSyncExternalStore(subscribe, () => queue, () => empty);
  return (
    <div className="notice-stack" aria-label="Bildirishnomalar" role="region">
      {items.slice(0, 3).map(item => <ToastCard key={item.id} item={item} />)}
    </div>
  );
}
