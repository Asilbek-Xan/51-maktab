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
    if (r.status === 401 || r.status === 403) {
      return NextResponse.json({ error: 'Login yoki parol noto‘g‘ri' }, { status: 401 });
    }
    const data = await r.json().catch(() => null);
    if (!r.ok || typeof data?.token !== 'string' || !data.token) {
      console.error('[panel/auth] Unexpected Django login response:', r.status);
      return NextResponse.json({ error: 'Kirish xizmati vaqtincha ishlamayapti. Birozdan so‘ng qayta urinib ko‘ring.' }, { status: 502 });
    }
    await setPanelToken(data.token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const timeout = error instanceof Error && error.name === 'TimeoutError';
    console.error('[panel/auth] Login request failed:', error);
    return NextResponse.json({ error: timeout ? 'Kirish serveri vaqtida javob bermadi. Qayta urinib ko‘ring.' : 'Kirish serveriga ulanib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.' }, { status: timeout ? 504 : 502 });
  }
}

export async function DELETE() {
  // Django'dagi tokenni ham bekor qilamiz (xato bo'lsa ham cookie o'chiriladi)
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await fetch(`${PANEL_API_URL}/logout/`, { method: 'POST', headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => null);
  }
  jar.delete(COOKIE);
  return NextResponse.json({ ok: true });
}
