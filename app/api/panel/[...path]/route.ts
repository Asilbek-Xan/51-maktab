import { stageResume, removeResume } from '@/lib/resume-store';
import { inspectResume } from '@/lib/resume-file';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { clearApiMemoryCache } from '@/lib/api';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';

/** Brauzer → Next (token httpOnly cookie'da) → Django panel API. Token hech qachon brauzer JS'iga chiqmaydi. */
async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Kirish talab qilinadi' }, { status: 401 });

  // Hamma so'rov (o'qish ham) panel API'ga boradi: ommaviy API 30 soniya keshlanadi,
  // faqat e'lon qilingan yozuvlarni va qisqartirilgan maydonlarni (masalan, yangilik matnisiz) qaytaradi.
  const segments = params.path.filter(Boolean);
  // "../" bilan panel API'dan tashqaridagi manzillarga chiqib ketishning oldini olamiz
  if (segments.some((s) => s === '.' || s === '..' || s.includes('/'))) {
    return NextResponse.json({ error: 'Noto‘g‘ri manzil' }, { status: 400 });
  }
  const suffix = segments.join('/');
  const url = `${PANEL_API_URL}/${suffix}/${req.nextUrl.search}`;
  const headers: Record<string, string> = { Authorization: `Token ${token}` };
  const ct = req.headers.get('content-type');
  if (ct) headers['Content-Type'] = ct;
  const hasBody = !['GET', 'HEAD', 'DELETE'].includes(req.method);

  const teacher = /^teachers(?:\/[1-9]\d*)?$/.test(suffix);
  let pending: Awaited<ReturnType<typeof stageResume>> | undefined;
  let remove = teacher && req.method === 'DELETE' && !!segments[1];
  try {
    let body: BodyInit | undefined;
    if (teacher && hasBody && ct?.startsWith('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('resume_file');
      remove = form.get('remove_resume') === '1' && !!segments[1];
      form.delete('resume_file');
      form.delete('remove_resume');
      if (file && typeof file !== 'string') {
        try { await inspectResume(file); }
        catch { return NextResponse.json({ error: '4 MB gacha yaroqli PDF yoki DOCX tanlang.' }, { status: 400 }); }
        try { pending = await stageResume(file); }
        catch { return NextResponse.json({ error: 'Serverda rezyume saqlash joyi mavjud emas.' }, { status: 503 }); }
      }
      delete headers['Content-Type'];
      body = form;
    } else if (hasBody) body = await req.arrayBuffer();
    const r = await fetch(url, { method: req.method, headers, body, cache: 'no-store', signal: AbortSignal.timeout(45_000) });
    if (r.ok && (pending || remove)) {
      const id = segments[1] || String((await r.clone().json()).id);
      if (pending) await pending.commit(id);
      else await removeResume(id);
    }
    if (!r.ok) {
      // Vercel loglarida sababni ko'rish uchun (vercel logs)
      const snippet = await r.clone().text().then((t) => t.slice(0, 300)).catch(() => '');
      console.error(`[panel] ${req.method} /${suffix}/ -> HTTP ${r.status}: ${snippet}`);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD' && r.ok) {
      // sayt keshini darhol yangilash
      clearApiMemoryCache();
      revalidateTag('api');
      revalidatePath('/', 'layout');
    }
    if (r.status === 401) return NextResponse.json({ error: 'Sessiya tugagan, qayta kiring' }, { status: 401 });
    if (r.status === 204) return new NextResponse(null, { status: 204 });
    return new NextResponse(await r.arrayBuffer(), { status: r.status, headers: { 'Content-Type': r.headers.get('content-type') || 'application/json' } });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    console.error(`[panel] ${req.method} /${suffix}/ -> ${timeout ? 'timeout' : 'fetch failed'}:`, error instanceof Error ? (error.cause ?? error.message) : error);
    return NextResponse.json({ error: timeout ? 'Server javob bermadi (45 soniya). Qayta urinib ko‘ring.' : 'Serverga ulanib bo‘lmadi. Qayta urinib ko‘ring.' }, { status: timeout ? 504 : 502 });
  } finally {
    await pending?.discard().catch(() => {});
  }
}

// Rasm yuklash sekin bo'lishi mumkin — Vercel funksiyasiga ko'proq vaqt
export const maxDuration = 60;

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
