// Faqat server tomonida: admin qurilmalariga Web Push bildirishnoma yuborish.
import webpush, { type PushSubscription } from 'web-push';
import { SITE_URL } from '@/lib/site';

/**
 * Obunalar Upstash Redis'da saqlanadi (Vercel → Storage → Upstash for Redis ulanganda
 * KV_REST_API_URL / KV_REST_API_TOKEN avtomatik qo'shiladi).
 */
const REDIS_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '');
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const SUBS_KEY = 'panel:push:subscriptions';

export const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';

/** Push ishlashi uchun hamma sozlamalar bormi */
export const pushConfigured = Boolean(REDIS_URL && REDIS_TOKEN && VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);

if (pushConfigured) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || SITE_URL || 'mailto:info@maktab51.uz', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

async function redis<T = unknown>(command: (string | number)[]): Promise<T> {
  const r = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(`Redis ${command[0]}: ${data.error || r.status}`);
  return data.result as T;
}

/** Brauzer bergan obuna obyektini tekshiradi (begona ma'lumot saqlanmasin) */
export function parseSubscription(value: unknown): PushSubscription | null {
  const v = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!v || typeof v.endpoint !== 'string' || !/^https:\/\//.test(v.endpoint) || v.endpoint.length > 1000) return null;
  if (typeof v.keys?.p256dh !== 'string' || typeof v.keys?.auth !== 'string') return null;
  return { endpoint: v.endpoint, keys: { p256dh: v.keys.p256dh, auth: v.keys.auth } };
}

export async function saveSubscription(sub: PushSubscription, username: string) {
  await redis(['HSET', SUBS_KEY, sub.endpoint, JSON.stringify({ ...sub, username, savedAt: new Date().toISOString() })]);
}

export async function removeSubscription(endpoint: string) {
  await redis(['HDEL', SUBS_KEY, endpoint]);
}

export type PushPayload = { title: string; body: string; url: string; tag?: string };

/** Hamma ro'yxatdagi qurilmalarga yuboradi; eskirgan (o'chirilgan) obunalarni tozalaydi. */
export async function sendPushToAll(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!pushConfigured) return { sent: 0, failed: 0 };
  const flat = await redis<string[]>(['HGETALL', SUBS_KEY]);
  const subs: PushSubscription[] = [];
  for (let i = 1; i < (flat?.length ?? 0); i += 2) {
    try { subs.push(JSON.parse(flat[i])); } catch { /* buzilgan yozuv */ }
  }
  let sent = 0; let failed = 0;
  await Promise.all(subs.map(async (sub) => {
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 60 * 60 * 24, urgency: 'high', timeout: 8000 });
      sent++;
    } catch (error) {
      failed++;
      const status = (error as { statusCode?: number }).statusCode;
      // 404/410 — foydalanuvchi bildirishnomani o'chirgan yoki brauzer obunani bekor qilgan
      if (status === 404 || status === 410) await removeSubscription(sub.endpoint).catch(() => null);
      else console.error('Push error:', status ?? (error instanceof Error ? error.message : error));
    }
  }));
  return { sent, failed };
}
