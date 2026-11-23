import { NextRequest, NextResponse } from 'next/server';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';
import { parseSubscription, pushConfigured, removeSubscription, saveSubscription, VAPID_PUBLIC_KEY } from '@/lib/push';

export const dynamic = 'force-dynamic';

/** Cookie'dagi token haqiqiy ekanini Django'dan tekshiradi — soxta cookie bilan obuna bo'lib bo'lmasin. */
async function panelUser(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const r = await fetch(`${PANEL_API_URL}/me/`, { headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return null;
    const d = await r.json().catch(() => ({}));
    return typeof d?.username === 'string' ? d.username : null;
  } catch { return null; }
}

/** Panel uchun: push yoqilganmi va brauzer obunasi uchun ochiq kalit */
export async function GET(req: NextRequest) {
  if (!req.cookies.get(COOKIE)?.value) return NextResponse.json({ error: 'Kirish talab qilinadi' }, { status: 401 });
  return NextResponse.json({ enabled: pushConfigured, publicKey: pushConfigured ? VAPID_PUBLIC_KEY : null });
}

/** Qurilmani ro'yxatga olish. Body: brauzerning PushSubscription JSON'i */
export async function POST(req: NextRequest) {
  if (!pushConfigured) return NextResponse.json({ error: 'Push bildirishnoma serverda sozlanmagan' }, { status: 503 });
  const username = await panelUser(req);
  if (!username) return NextResponse.json({ error: 'Sessiya tugagan, qayta kiring' }, { status: 401 });
  const sub = parseSubscription(await req.json().catch(() => null));
  if (!sub) return NextResponse.json({ error: 'Noto‘g‘ri obuna ma’lumoti' }, { status: 400 });
  try {
    await saveSubscription(sub, username);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[push] save:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Saqlab bo‘lmadi' }, { status: 502 });
  }
}

/** Qurilmani ro'yxatdan chiqarish (panel'dan chiqishda). Body: { endpoint } */
export async function DELETE(req: NextRequest) {
  if (!pushConfigured) return NextResponse.json({ ok: true });
  if (!req.cookies.get(COOKIE)?.value) return NextResponse.json({ error: 'Kirish talab qilinadi' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : '';
  if (!endpoint) return NextResponse.json({ error: 'endpoint kerak' }, { status: 400 });
  await removeSubscription(endpoint).catch(() => null);
  return NextResponse.json({ ok: true });
}
