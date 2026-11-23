// Faqat server tomonida (route handler / server component) ishlatiladi.
import { cookies } from 'next/headers';
import { API_BASE_URL, API_V1_PREFIX } from '@/lib/api';
import { COOKIE } from '@/lib/panel';

/** Django panel API manzili, masalan https://.../api/v1/panel */
export const PANEL_API_URL = `${API_BASE_URL}${(process.env.PANEL_API_PREFIX || `${API_V1_PREFIX}/panel`).replace(/\/$/, '')}`;

/** Panel tokenini httpOnly cookie'ga yozadi (brauzer JS'i uni ko'rmaydi). */
export async function setPanelToken(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}
