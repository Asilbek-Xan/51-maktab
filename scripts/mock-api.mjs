// Docker to'liq testi uchun soxta Django API (faqat xotirada, haqiqiy bazaga tegmaydi).
// Ommaviy /api/v1/... va panel /api/v1/panel/... endpointlarini taqlid qiladi.
import { createServer } from 'node:http';

const USER = { username: 'test', password: 'test-parol-123' };
let token = 'tok-1';
const school = {
  name: 'Mock 51-maktab', short_name: '51-maktab', district: 'Muzrabot', tagline: 'Test shiori',
  welcome_text: 'Xush kelibsiz', intro_text: 'Intro', logo: null, description: 'Tavsif', history: 'Tarix',
  director_name: 'Direktor Testov', director_photo: null, director_message: 'Salom',
  address: 'Manzil', phone: '+998 90 000 00 00', email: 'info@example.uz', working_hours: '9-18',
  latitude: null, longitude: null, telegram: '', instagram: '', facebook: '', youtube: '',
};
const db = {
  news: [{ id: 1, title: 'Mock yangilik birinchi', slug: 'mock-yangilik-birinchi', kind: 'yangilik', kind_label: 'Yangilik', summary: 'Qisqa', content: 'Toliq matn', image: null, thumbnail: null, is_pinned: false, is_published: true, published_at: '2026-12-01T09:00:00Z' }],
  teachers: [{ id: 1, full_name: 'Aliyev Vali', subject: 'Matematika', position: "Fan o'qituvchisi", category: 'oliy', category_label: 'Oliy toifa', experience_years: 10, photo: null, bio: '', is_active: true }],
  achievements: [],
  banners: [],
  messages: [],
};
let nextId = 100;
const contacts = [];

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(data === undefined ? '' : JSON.stringify(data));
};
const page = (list) => ({ count: list.length, next: null, previous: null, results: list });
const visible = (key, row) => row.is_published !== false && row.is_active !== false;

async function body(req, url) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const buf = Buffer.concat(chunks);
  const type = req.headers['content-type'] || '';
  if (!buf.length) return {};
  if (type.includes('application/json')) return JSON.parse(buf.toString());
  const form = await new Request(url, { method: 'POST', headers: { 'content-type': type }, body: buf }).formData();
  const out = {};
  for (const [k, v] of form) out[k] = typeof v === 'string' ? (v === 'true' ? true : v === 'false' ? false : v) : `/media/${v.name}`;
  return out;
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://mock');
  const p = url.pathname;
  try {
    if (p === '/health') return json(res, 200, { ok: true, contacts: contacts.length });
    if (p === '/test/contacts') return json(res, 200, contacts);

    // ---- Panel API ----
    if (p.startsWith('/api/v1/panel/')) {
      const rest = p.slice('/api/v1/panel/'.length).replace(/\/$/, '');
      if (rest === 'login' && req.method === 'POST') {
        const b = await body(req, url);
        return b.username === USER.username && b.password === USER.password ? json(res, 200, { token }) : json(res, 401, { detail: 'xato' });
      }
      if (req.headers.authorization !== `Token ${token}`) return json(res, 401, { detail: 'token' });
      if (rest === 'logout') return json(res, 204);
      if (rest === 'me') return json(res, 200, { username: USER.username });
      if (rest === 'change-password') {
        const b = await body(req, url);
        if (b.old_password !== USER.password) return json(res, 400, { old_password: ["Joriy parol noto'g'ri"] });
        USER.password = b.new_password; token = 'tok-' + (++nextId);
        return json(res, 200, { detail: 'ok', token });
      }
      if (rest === 'school') {
        if (req.method === 'PATCH') Object.assign(school, await body(req, url));
        return json(res, 200, school);
      }
      const [key, idText] = rest.split('/');
      const list = db[key];
      if (!list) return json(res, 404, { detail: 'yoq' });
      if (!idText) {
        if (req.method === 'GET') return json(res, 200, page(list));
        if (req.method === 'POST' && key !== 'messages') {
          const row = { id: ++nextId, ...(await body(req, url)) };
          if (key === 'news') row.slug ||= `yangilik-${row.id}`;
          list.unshift(row);
          return json(res, 201, row);
        }
        return json(res, 405, {});
      }
      const row = list.find((r) => String(r.id) === idText);
      if (!row) return json(res, 404, { detail: 'yoq' });
      if (req.method === 'GET') return json(res, 200, row);
      if (req.method === 'PATCH' || req.method === 'PUT') { Object.assign(row, await body(req, url)); return json(res, 200, row); }
      if (req.method === 'DELETE') { list.splice(list.indexOf(row), 1); return json(res, 204); }
      return json(res, 405, {});
    }

    // ---- Ommaviy API ----
    if (p.startsWith('/api/v1/')) {
      const rest = p.slice('/api/v1/'.length).replace(/\/$/, '');
      if (rest === 'contact' && req.method === 'POST') {
        const b = await body(req, url);
        contacts.push(b);
        db.messages.unshift({ id: ++nextId, ...b, created_at: new Date().toISOString() });
        return json(res, 201, { ok: true });
      }
      if (rest === 'school') return json(res, 200, school);
      const pub = (key) => db[key].filter((r) => visible(key, r));
      if (rest === 'home') return json(res, 200, { school, banners: pub('banners'), news: pub('news'), achievements: pub('achievements'), teachers_count: pub('teachers').length });
      if (rest === 'banners') return json(res, 200, pub('banners'));
      const [key, slug] = rest.split('/');
      if (db[key] && key !== 'messages') {
        if (!slug) return json(res, 200, page(pub(key)));
        const row = pub(key).find((r) => r.slug === slug || String(r.id) === slug);
        return row ? json(res, 200, row) : json(res, 404, { detail: 'yoq' });
      }
    }
    json(res, 404, { detail: 'yoq' });
  } catch (error) {
    json(res, 500, { detail: String(error) });
  }
}).listen(8000, '0.0.0.0', () => console.log('mock-api :8000'));
