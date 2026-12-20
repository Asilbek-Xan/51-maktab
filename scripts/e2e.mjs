// To'liq integratsiya testi: web konteyner ichida, soxta Django (mock) bilan ishlaydi.
// Ishga tushirish: ./scripts/docker-full-test.sh
const base = 'http://127.0.0.1:3000';
const mock = process.env.API_BASE_URL;
let failed = 0;
let cookie = '';

function check(name, ok, info = '') {
  console.log(`${ok ? 'OK  ' : 'XATO'} ${name}${info ? ' — ' + info : ''}`);
  if (!ok) failed++;
}
async function req(method, path, { body, json, auth = true, headers = {} } = {}) {
  const h = { ...headers };
  if (auth && cookie) h.cookie = cookie;
  if (json !== undefined) { h['content-type'] = 'application/json'; body = JSON.stringify(json); }
  const r = await fetch(base + path, { method, body, headers: h, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  const set = r.headers.getSetCookie().find((c) => c.startsWith('panel_token='));
  if (set) cookie = set.split(';')[0];
  return r;
}
const text = async (path) => (await req('GET', path, { auth: false })).text();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Kirish
check('Noto‘g‘ri parol → 401', (await req('POST', '/api/panel/auth', { json: { username: 'test', password: 'yoq' } })).status === 401);
check('Cookie berilmadi', !cookie);
let r = await req('POST', '/api/panel/auth', { json: { username: 'test', password: 'test-parol-123' } });
check('To‘g‘ri login → 200 va cookie', r.status === 200 && !!cookie);
const setCookie = r.headers.getSetCookie().join(';').toLowerCase();
check('Cookie httpOnly', setCookie.includes('httponly'));
check('/admin cookie bilan ochiladi', (await req('GET', '/admin')).status === 200);
check('/admin/news cookie bilan ochiladi', (await req('GET', '/admin/news')).status === 200);
r = await req('GET', '/api/panel/account');
check('Hisob: foydalanuvchi nomi', (await r.json()).username === 'test');

// 2. Yangilik CRUD → sayt keshi yangilanadi
r = await req('GET', '/api/panel/news?page_size=200');
check('Panel: yangiliklar ro‘yxati', r.ok && (await r.json()).count === 1);
const fd = new FormData();
fd.append('title', 'Docker test yangiligi'); fd.append('kind', 'yangilik'); fd.append('content', 'Matn');
fd.append('is_published', 'true'); fd.append('image', new File([new Uint8Array([137, 80, 78, 71])], 'rasm.png', { type: 'image/png' }));
r = await req('POST', '/api/panel/news', { body: fd });
const created = await r.json();
check('Panel: yangilik qo‘shish (rasm bilan)', r.status === 201 && created.image === '/media/rasm.png', r.status);
await req('GET', '/'); await sleep(500);
check('Bosh sahifa yangi yangilikni ko‘rsatadi', (await text('/')).includes('Docker test yangiligi'));
check('Yangiliklar sahifasi', (await text('/yangiliklar')).includes('Docker test yangiligi'));
r = await req('GET', `/yangiliklar/${created.slug}`, { auth: false });
check('Yangilik batafsil sahifasi', r.status === 200 && (await r.text()).includes('Docker test yangiligi'));
r = await req('PATCH', `/api/panel/news/${created.id}`, { json: { title: 'Tahrirlangan yangilik' } });
check('Panel: tahrirlash', r.ok && (await r.json()).title === 'Tahrirlangan yangilik');
await req('GET', '/yangiliklar'); await sleep(500);
check('Tahrir saytda ko‘rinadi', (await text('/yangiliklar')).includes('Tahrirlangan yangilik'));
r = await req('DELETE', `/api/panel/news/${created.id}`);
check('Panel: o‘chirish → 204', r.status === 204);

// 3. Xodim + rezyume fayli
const pdf = new TextEncoder().encode('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const tf = new FormData();
for (const [k, v] of Object.entries({ full_name: 'Karimova Nodira', position: "Fan o'qituvchisi", subject: 'Fizika', category: 'birinchi', bio: 'Tajriba 5 yil', is_active: 'true' })) tf.append(k, v);
tf.append('resume_file', new File([pdf], 'cv.pdf', { type: 'application/pdf' }));
r = await req('POST', '/api/panel/teachers', { body: tf });
const teacher = await r.json();
check('Xodim + PDF rezyume qo‘shish', r.status === 201 && !!teacher.id, r.status);
check('resume_file Django’ga yuborilmadi', !('resume_file' in teacher));
r = await req('GET', `/api/resumes/${teacher.id}`, { auth: false });
check('Ommaviy rezyume → PDF', r.status === 200 && r.headers.get('content-type') === 'application/pdf');
check('Panel rezyume HEAD → 200', (await req('HEAD', `/api/panel/resumes/${teacher.id}`)).status === 200);
await req('GET', '/rahbariyat'); await sleep(500);
const rah = await text('/rahbariyat');
check('Rahbariyat: xodim va rezyume havolasi', rah.includes('Karimova Nodira') && rah.includes(`/api/resumes/${teacher.id}`));
const bad = new FormData(); bad.append('full_name', 'X'); bad.append('resume_file', new File(['salom'], 'cv.pdf'));
r = await req('PATCH', `/api/panel/teachers/${teacher.id}`, { body: bad });
check('Yaroqsiz rezyume → 400', r.status === 400);
const rm = new FormData(); rm.append('remove_resume', '1');
r = await req('PATCH', `/api/panel/teachers/${teacher.id}`, { body: rm });
check('Rezyumeni olib tashlash', r.ok && (await req('GET', `/api/resumes/${teacher.id}`, { auth: false })).status === 404);
r = await req('DELETE', `/api/panel/teachers/${teacher.id}`);
check('Xodimni o‘chirish', r.status === 204);

// 4. Maktab ma'lumoti (singleton)
r = await req('PATCH', '/api/panel/school', { json: { tagline: 'Docker shiori' } });
check('Maktab ma’lumotini saqlash', r.ok);
await req('GET', '/'); await sleep(500);
check('Yangi shior saytda', (await text('/')).includes('Docker shiori'));

// 5. Murojaat → Django → panel
r = await req('POST', '/api/contact', { auth: false, json: { name: 'Docker Test', phone: '+998 90 123 45 67', message: 'Sinov murojaati', elapsed: 5000 } });
check('Murojaat yuborish → 201', r.status === 201, r.status);
const got = await fetch(mock + '/test/contacts').then((x) => x.json());
check('Murojaat Django’ga yetdi (telefon formatlangan)', got.at(-1)?.phone === '+998 90 123 45 67');
r = await req('GET', '/api/panel/messages?page_size=20');
check('Murojaat panelda ko‘rinadi', (await r.json()).results.some((m) => m.name === 'Docker Test'));

// 6. Xavfsizlik
r = await req('GET', '/api/panel/news%2F..%2Flogin');
check('Yo‘l bilan chiqib ketish (news%2F..%2Flogin) → 400', r.status === 400, r.status);
check('Soxta cookie → 401', (await fetch(base + '/api/panel/news', { headers: { cookie: 'panel_token=soxta' } })).status === 401);
check('Murojaat Django’dan o‘chirilmaydi (faqat panel orqali)', (await req('POST', '/api/panel/messages', { json: { name: 'x' } })).status === 405);

// 7. Parol almashtirish va chiqish
r = await req('POST', '/api/panel/account', { json: { current_password: 'yoq', new_password: 'yangi-parol-123' } });
check('Noto‘g‘ri joriy parol → xato', r.status === 400);
const old = cookie;
r = await req('POST', '/api/panel/account', { json: { current_password: 'test-parol-123', new_password: 'yangi-parol-123' } });
check('Parol almashdi, yangi token cookie’da', r.ok && cookie !== old);
check('Yangi token ishlaydi', (await req('GET', '/api/panel/account')).ok);
r = await req('DELETE', '/api/panel/auth');
check('Chiqish cookie’ni o‘chiradi', r.ok && r.headers.getSetCookie().some((c) => c.startsWith('panel_token=;') || /panel_token=.*(Max-Age=0|Expires=Thu, 01 Jan 1970)/i.test(c)));

console.log(failed ? `\n${failed} ta test XATO` : '\nHamma testlar o‘tdi');
process.exit(failed ? 1 : 0);
