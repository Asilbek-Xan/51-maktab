export const API_BASE_URL = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'https://maktab51.pythonanywhere.com').replace(/\/$/, '');
export const API_V1_PREFIX = '/api/v1';

/** Sahifalar necha soniya keshda turadi (PythonAnywhere sekin bo'lgani uchun har so'rovda urilmaymiz). */
export const REVALIDATE = 60;

/** Bazadagi namunaviy (demo_*) xodim rasmlari ko'rsatilmaydi — o'rniga ism bosh harflari chiqadi */
export function teacherPhotoUrl(src: string | null | undefined): string | null {
  if (!src || /\/demo_[^/]*$/i.test(src)) return null;
  return mediaUrl(src);
}

/** Backend nisbiy yo'l ("/media/logo.png") qaytarsa ham ishlaydi. */
export function mediaUrl(src: string | null | undefined): string | null {
  if (!src) return null;
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) return src;
  return `${API_BASE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}

/** API xato bersa qaytariladigan oxirgi muvaffaqiyatli javoblar (zaxira) */
const successfulResponses = new Map<string, unknown>();
const pendingResponses = new Map<string, Promise<unknown>>();
const MAX_FALLBACK_ENTRIES = 200;

export class ApiError extends Error {
  constructor(path: string, readonly status: number) {
    super(`API GET ${path} returned HTTP ${status}`);
  }
}

export async function apiGet<T>(path: string, revalidate: number = REVALIDATE): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${API_BASE_URL}${API_V1_PREFIX}${path}`, {
      next: { revalidate, tags: ['api'] },
      signal: controller.signal,
    });
    if (!response.ok) throw new ApiError(path, response.status);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Admin panelda o'zgarish bo'lganda chaqiriladi — eski ma'lumot ko'rsatilmasin. */
export function clearApiMemoryCache() {
  successfulResponses.clear();
  pendingResponses.clear();
}

/**
 * Asosiy kesh — Next data cache (revalidate + 'api' tegi, panel o'zgarishida tozalanadi).
 * Xotiradagi nusxa faqat zaxira: API xato bersa, oxirgi muvaffaqiyatli javob qaytariladi.
 */
export async function safeGet<T>(path: string, { missingPage }: { missingPage?: () => never } = {}): Promise<T | null> {
  let request = pendingResponses.get(path) as Promise<T> | undefined;
  if (!request) {
    request = apiGet<T>(path);
    pendingResponses.set(path, request);
  }
  try {
    const value = await request;
    if (pendingResponses.get(path) === request) {
      successfulResponses.delete(path);
      successfulResponses.set(path, value);
      if (successfulResponses.size > MAX_FALLBACK_ENTRIES) {
        const oldest = successfulResponses.keys().next();
        if (!oldest.done) successfulResponses.delete(oldest.value);
      }
    }
    return value;
  } catch (error) {
    if (missingPage && error instanceof ApiError && error.status === 404) missingPage();
    console.error('API error:', error instanceof Error ? error.message : error);
    return (successfulResponses.get(path) as T | undefined) ?? null;
  } finally {
    if (pendingResponses.get(path) === request) pendingResponses.delete(path);
  }
}

export interface SchoolProfile {
  name: string; short_name: string; district: string; tagline: string;
  welcome_text: string; intro_text: string; logo: string | null;
  description: string; history: string;
  director_name: string; director_photo: string | null; director_message: string;
  address: string; phone: string; email: string; working_hours: string;
  latitude: string | null; longitude: string | null;
  telegram: string; instagram: string; facebook: string; youtube: string;
}
export interface NewsItem {
  id: number; title: string; slug: string; kind: 'yangilik' | 'elon'; kind_label: string;
  summary: string; image: string | null; thumbnail: string | null;
  is_pinned: boolean; published_at: string | null; content?: string;
}
export interface TeacherItem {
  id: number; full_name: string; subject: string; position: string;
  category: string; category_label: string; experience_years: number | null;
  photo: string | null; bio: string;
}
export interface BannerItem { id: number; title: string; subtitle: string; image: string; link_url: string; button_text: string; }
export interface AchievementItem {
  id: number; title: string; student_name: string; grade: string; level: string; level_label: string;
  place: number | null; date: string; description: string; image: string | null;
  teacher: { id: number; full_name: string } | null;
}
export interface HomeData {
  school: SchoolProfile; banners: BannerItem[];
  news: NewsItem[]; achievements: AchievementItem[]; teachers_count: number;
}
export interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

export function dateLabel(value: string | null | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'medium', timeZone: 'Asia/Samarkand' }).format(date);
}
