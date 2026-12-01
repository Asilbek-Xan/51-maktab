import type { Metadata } from "next";
import "./globals.css";
import { Poppins, JetBrains_Mono } from "next/font/google";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/lib/site";
import type { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#0046e0",
};

/** Standart — kunduzgi (light) rejim; foydalanuvchi tungi rejimni tanlagan bo'lsa, sahifa chizilishidan oldin qo'llanadi — oq "miltillash" bo'lmaydi */
const themeScript = `try{var t=localStorage.getItem('theme');var d=t==='dark';var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light'}catch(_){}`;

const poppins = Poppins({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "500", "700"], variable: "--font-mono", display: "swap" });

const siteTitle = "51-sonli maktab | Muzrabot tumani, Surxondaryo viloyati";
const siteDescription = "Surxondaryo viloyati Muzrabot tumani 51-sonli umumiy o'rta ta'lim maktabining rasmiy axborot portali.";

// Canonical bu yerda berilmaydi: aks holda o'z canonical'i yo'q sahifalar bosh sahifaga ishora qilib qoladi.
export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(`${SITE_URL}/`) } : {}),
  title: { default: siteTitle, template: "%s | 51-sonli maktab" },
  description: siteDescription,
  verification: { yandex: "a3c37a21a3aa3989"},
  openGraph: {
    type: "website",
    locale: "uz_UZ",
    siteName: SITE_NAME,
    title: siteTitle,
    description: siteDescription,
    ...(SITE_URL ? { images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: siteTitle }] } : {}),
  },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription, ...(SITE_URL ? { images: [OG_IMAGE] } : {}) },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" className={`scroll-smooth ${poppins.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-screen bg-paper font-sans text-ink selection:bg-brand-600 selection:text-white">{children}</body>
    </html>
  );
}
