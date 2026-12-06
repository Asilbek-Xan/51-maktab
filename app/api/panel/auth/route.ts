import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL, setPanelToken } from '@/lib/panel-server';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || !password) return NextResponse.json({ error: 'Login va parolni kiriting' }, { status: 400 });
  try {
    const r = await fetch(`${PANEL_API_URL}/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    if ([400, 401, 403].includes(r.status)) {
      return NextResponse.json({ error: 'Login yoki parol noto‘g‘ri' }, { status: 401 });
    }
    if (r.status === 429) {
      const retryAfter = r.headers.get('retry-after');
      return NextResponse.json({ error: 'Kirish xizmati vaqtincha band. Keyinroq qayta urinib ko‘ring.' }, {
        status: 429,
        headers: retryAfter ? { 'Retry-After': retryAfter } : undefined,
      });
    }
    if (!r.ok) {
      return NextResponse.json({ error: 'Kirish xizmati vaqtincha ishlamayapti' }, { status: 502 });
    }
    const data = await r.json();
    if (typeof data?.token !== 'string' || !data.token) {
      return NextResponse.json({ error: 'Kirish xizmati vaqtincha ishlamayapti' }, { status: 502 });
    }
    setPanelToken(data.token);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Serverga ulanib bo‘lmadi' }, { status: 502 });
  }
}

export async function DELETE() {
  // Django'dagi tokenni ham bekor qilamiz (xato bo'lsa ham cookie o'chiriladi)
  const token = cookies().get(COOKIE)?.value;
  if (token) {
    await fetch(`${PANEL_API_URL}/logout/`, { method: 'POST', headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => null);
  }
  cookies().delete(COOKIE);
  return NextResponse.json({ ok: true });
}
