/** Taqqoslash uchun: kichik harf, apostrof va ortiqcha bo'shliqlarsiz */
export const norm = (s?: string | null) => (s || '').toLowerCase().replace(/['‘’ʻʼ`]/g, '').replace(/\s+/g, ' ').trim();

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}
