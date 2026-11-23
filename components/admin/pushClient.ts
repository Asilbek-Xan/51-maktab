'use client';

/** Brauzer tomoni: admin qurilmasini push bildirishnomaga ro'yxatdan o'tkazish / chiqarish. */
const SW_URL = '/sw.js';
const SW_SCOPE = '/admin';

export type PushState = 'on' | 'off' | 'server-off' | 'unsupported';

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
}

/** iPhone/iPad'da push faqat "Bosh ekranga qo'shilgan" ilovada ishlaydi */
export function isIosBrowserTab() {
  if (typeof window === 'undefined') return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

function base64UrlToBytes(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function activeRegistration() {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  await new Promise<void>((resolve) => {
    if (!worker) return resolve();
    worker.addEventListener('statechange', () => { if (worker.state === 'activated') resolve(); });
    setTimeout(resolve, 10_000);
  });
  return reg;
}

/**
 * Ruxsat berilgan bo'lsa, qurilmani serverda ro'yxatga oladi (har kirishda qayta yuboriladi —
 * server kaliti almashsa yoki obuna yo'qolsa ham tiklanadi).
 */
export async function syncPushSubscription(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission !== 'granted') return 'off';
  const cfg = await fetch('/api/panel/push', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
  if (!cfg?.enabled || !cfg.publicKey) return 'server-off';

  const reg = await activeRegistration();
  const key = base64UrlToBytes(cfg.publicKey);
  let sub = await reg.pushManager.getSubscription();
  // Server kaliti o'zgargan bo'lsa — eski obuna yaroqsiz
  const current = sub?.options.applicationServerKey;
  if (sub && current && !new Uint8Array(current).every((b, i) => b === key[i])) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

  const r = await fetch('/api/panel/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
  return r.ok ? 'on' : 'off';
}

/** Panel'dan chiqishda: bu qurilmaga boshqa bildirishnoma kelmasin */
export async function removePushSubscription() {
  if (!pushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await fetch('/api/panel/push', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => null);
    await sub.unsubscribe();
  } catch { /* chiqish baribir davom etadi */ }
}
