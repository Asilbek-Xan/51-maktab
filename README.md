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

## Docker orqali sinash

Docker Engine va Docker Compose v2 yoki yangiroq versiya kerak.

```sh
./scripts/docker-test.sh
```

Skript Next.js konteynerini yig‘adi, ishga tushiradi, 7 ta sahifani va
/admin dan login sahifasiga yo‘naltirishni tekshiradi. Docker bo‘sh portni tanlaydi.
Sayt manzili terminalda chiqadi. Aniq port uchun `WEB_PORT=3100 ./scripts/docker-test.sh`
ishlating. To‘xtatish uchun `docker compose down` buyrug‘ini bajaring.

Django tashqi xizmat sifatida ishlaydi. Boshqa server uchun loyiha ildizidagi
`.env` fayliga `API_BASE_URL` va kerak bo‘lsa `NEXT_PUBLIC_SITE_URL` yozib,
skriptni qayta ishga tushiring. Konteyner ichida localhost konteynerning o‘zidir.
Sahifalar zaxira ma’lumotlar bilan ochilishi mumkin. Ushbu test Django’dagi
haqiqiy ma’lumotlarni, login va xabar yuborishni tekshirmaydi.

### To‘liq integratsiya testi

```sh
./scripts/docker-full-test.sh
```

Bu test alohida `maktab51-test` Docker loyihasida soxta Django API
(`scripts/mock-api.mjs`) bilan ishlaydi. U haqiqiy bazaga va asosiy `resumes`
diskiga tegmaydi va oxirida o‘zini o‘chiradi. Tekshiradigan narsalar:

- Login va logout, httpOnly cookie.
- Yangilik qo‘shish, tahrirlash va o‘chirish, so‘ng saytda darhol ko‘rinishi.
- Xodim rezyumesini yuklash, ochish va o‘chirish.
- Maktab ma’lumoti.
- Murojaat yuborish va uning panelda ko‘rinishi.
- Parol almashtirish va proxy himoyasi.

Testlar `scripts/e2e.mjs` faylida.

## Xodim rezyumesi

Yangi xodim uchun «Rezyumedan» yoki «Qo‘lda» usulini tanlang.
«Rezyumedan» rejimi PDFning dastlabki ikki sahifasi yoki DOCX matnidan
ism, lavozim, fan, toifa va tajribani aniqlashga urinadi. Natijani tekshiring.
Skanerlangan hujjatlarda matn tanilmasa, kerakli maydonlarni to‘ldiring.
PDF matni brauzerda mahalliy PDF.js 6.4.299 orqali o‘qiladi.
Fayl 4 MB gacha bo‘lishi kerak. Faqat «Saqlash» bosilganda yuboriladi.
«Qo‘lda» rejimida fayl talab qilinmaydi va tanlangan rezyume yuborilmaydi.
Xodim ommaga ochiq bo‘lsa, rezyume ham ochiq bo‘ladi.

Django xodim yozuvini saqlaydi. Fayllar Next.js serveridagi `.resumes/`
papkasida, Docker Compose orqali esa `resumes` nomli doimiy diskda turadi.
Server ko‘chirilganda shu diskni ham zaxiralang. `docker compose down -v`
diskni o‘chiradi. Bir nechta server ishlatilsa, umumiy doimiy disk kerak.
Vercel kabi yozilmaydigan fayl tizimlarida alohida fayl ombori kerak.
