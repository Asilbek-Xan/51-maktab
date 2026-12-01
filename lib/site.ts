import type { Metadata } from 'next';

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (configuredSiteUrl
  ? `${/^https?:\/\//i.test(configuredSiteUrl) ? '' : 'https://'}${configuredSiteUrl}`.replace(/\/$/, '')
  : null) as string | null;

export function absoluteSiteUrl(path = '/') {
  if (!SITE_URL) return undefined;
  return new URL(path, `${SITE_URL}/`).toString();
}

export const SITE_NAME = '51-sonli maktab';
export const OG_IMAGE = '/og-image.png';

/**
 * Maktab joylashuvi. Admin paneldagi latitude/longitude to'ldirilsa — o'sha ishlatiladi.
 * Aks holda shu zaxira qiymatlar. Aniq koordinatani Google Maps'da maktab binosini
 * o'ng tugma bilan bosib olib, LAT/LNG ga yozing (masalan 37.4123, 66.8456).
 */
export const SCHOOL_LOCATION = {
  address: "51-sonli maktab, Do'stlik MFY, Muzrabot tumani, Surxondaryo viloyati",
  lat: 37.44628266854656 as number | null,
  lng: 66.81926920101212 as number | null,
};

export function schoolGeo(school?: { latitude?: string | null; longitude?: string | null; address?: string } | null) {
  const lat = Number.parseFloat(school?.latitude ?? '') || SCHOOL_LOCATION.lat;
  const lng = Number.parseFloat(school?.longitude ?? '') || SCHOOL_LOCATION.lng;
  const hasCoords = lat != null && lng != null;
  const query = hasCoords ? `${lat},${lng}` : SCHOOL_LOCATION.address;
  const q = encodeURIComponent(query);
  return {
    lat: hasCoords ? lat : null,
    lng: hasCoords ? lng : null,
    embedUrl: `https://maps.google.com/maps?q=${q}&z=${hasCoords ? 16 : 14}&output=embed`,
    linkUrl: `https://www.google.com/maps/search/?api=1&query=${q}`,
  };
}

/**
 * Oddiy sahifalar uchun bir xil SEO metadata: sarlavha, tavsif va (sayt manzili ma'lum bo'lsa)
 * canonical, Open Graph va Twitter kartochkasi.
 */
export function pageMetadata(path: string, title: string, description: string, shareDescription = description): Metadata {
  const url = absoluteSiteUrl(path);
  const image = absoluteSiteUrl(OG_IMAGE);
  if (!url || !image) return { title, description };
  const shareTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: shareTitle, description: shareDescription, url, type: 'website', siteName: SITE_NAME, locale: 'uz_UZ', images: [image] },
    twitter: { card: 'summary_large_image', title: shareTitle, description: shareDescription, images: [image] },
  };
}

/**
 * Qo'ng'iroqlar jadvali (bosh sahifadagi "Hozir qaysi dars" vidjeti uchun).
 * Maktabning haqiqiy jadvaliga moslab o'zgartiring. Vaqt — Toshkent vaqti.
 */
export const BELL_SCHEDULE: { start: string; end: string }[] = [
  { start: '08:00', end: '08:45' },
  { start: '08:50', end: '09:35' },
  { start: '09:45', end: '10:30' },
  { start: '10:35', end: '11:20' },
  { start: '11:25', end: '12:10' },
  { start: '12:15', end: '13:00' },
];
/** Dars bo'ladigan kunlar: 1 = dushanba … 6 = shanba (0 = yakshanba) */
export const SCHOOL_DAYS = [1, 2, 3, 4, 5, 6];

/** Bosh sahifadagi "Kun maqoli" — har kuni navbatdagisi chiqadi */
export const PROVERBS = [
  'Ilm — aql chirog‘i.',
  'Bilim — bitmas xazina.',
  'Ilmli ming yashar, ilmsiz bir yashar.',
  'Oltin olma, duo ol.',
  'O‘qigan o‘zar, o‘qimagan to‘zar.',
  'Kitob — bilim bulog‘i.',
  'Ustoz otangdek ulug‘.',
  'Mehnat — mehnatning tagi rohat.',
  'Yaxshi so‘z — jon ozig‘i.',
  'Bir bilganni ming bilgandan so‘ra.',
  'Odobni odobsizdan o‘rgan.',
  'Til — dil kaliti.',
  'Ilm olish — igna bilan quduq qazish.',
  'Vaqting ketdi — baxting ketdi.',
];
