# 51-maktab — sayt + alohida admin panel

## Ishga tushirish
```bash
npm install
npm run dev        # http://localhost:3000
```
`.env.local`: `API_BASE_URL` yoki `NEXT_PUBLIC_API_URL` (Django manzili, standart: `https://maktab51.pythonanywhere.com`)
va ixtiyoriy `PANEL_API_PREFIX` (admin panel API, standart: `/api/v1/panel`).

**SEO uchun majburiy:** `NEXT_PUBLIC_SITE_URL=https://sayt-domeni.uz` (Vercel'da `VERCEL_PROJECT_PRODUCTION_URL` avtomatik).
Bu bo'lmasa sitemap bo'sh qaytadi, canonical, JSON-LD va OG rasmlar chiqmaydi.

**Murojaat → Telegram:** `TELEGRAM_BOT_TOKEN` (@BotFather'dan) va `TELEGRAM_CHAT_ID` (xabar boradigan chat/guruh ID)
o'rnatilsa, har bir yangi murojaat Telegram'ga yuboriladi. Ular bo'lmasa murojaat faqat admin panelga tushadi.

**Murojaat → push bildirishnoma (sayt yopiq bo'lsa ham):** admin panelda "Bildirishnomani yoqish" bosilgan
qurilmalarga har bir yangi murojaat haqida bildirishnoma keladi. Vercel'da kerak:
`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (`npx web-push generate-vapid-keys`) va Upstash Redis
(Vercel → Storage → Upstash for Redis — `KV_REST_API_URL`/`KV_REST_API_TOKEN` avtomatik qo'shiladi).
Ular bo'lmasa bildirishnoma faqat panel ochiq turganda keladi. iPhone'da: Safari → Ulashish → Bosh ekranga qo'shish.

**Xarita:** admin paneldagi maktab ma'lumotiga `latitude`/`longitude` kiritilsa — xarita aniq nuqtani ko'rsatadi.
Aks holda `lib/site.ts` dagi `SCHOOL_LOCATION` (manzil bo'yicha qidiruv) ishlatiladi.

## Nima o'zgardi
- Dizayn referens saytdagi uslubda (yorqin ko'k hero, yumaloq kartalar, light tema).
- Navbar/footer'dagi "51" belgisi olib tashlandi — logotip `GET /api/v1/school/` dagi `logo` maydonidan olinadi.
- Tezlik: `no-store` va `force-dynamic` olib tashlandi → sahifalar 60 soniya keshlanadi (ISR),
  API 8 soniyada javob bermasa sahifa qotib qolmaydi, rasmlar lazy-load.
- Yangiliklar uchun alohida sahifa: `/yangiliklar/[slug]`.

## Admin panel (`/admin`)
Django adminidan butunlay alohida, yengil va light. Faqat: yangiliklar, murojaatlar, xodimlar, yutuqlar,
bannerlar va maktab ma'lumoti (logotip bilan). Token httpOnly cookie'da, brauzer JS'ida ko'rinmaydi.
Backend tomoni: `backend/panel_api.py` (cheklangan DRF endpointlar: login, logout, me, change-password va resurslar + "Maktab xodimi" guruhi) —
fayl ichidagi 4 qadamni bajaring. Panel o'zgartirgach, sayt keshi darhol yangilanadi.
