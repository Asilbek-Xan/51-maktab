import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Boshqaruv paneli',
  robots: { index: false, follow: false },
  // iPhone'da push faqat "Bosh ekranga qo'shish" orqali o'rnatilgan ilovada ishlaydi
  manifest: '/admin.webmanifest',
  appleWebApp: { capable: true, title: '51-maktab panel', statusBarStyle: 'default' },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-slate-50">{children}</div>;
}
