import type { Metadata } from 'next';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import PageBanner from '@/components/PageBanner';
import ContactForm from '@/components/ContactForm';
import { safeGet, SchoolProfile } from '@/lib/api';
import JsonLd from '@/components/JsonLd';
import SchoolMap from '@/components/SchoolMap';
import EmptyState from '@/components/EmptyState';
import SectionHead from '@/components/SectionHead';
import { absoluteSiteUrl, schoolGeo, pageMetadata } from '@/lib/site';

export const revalidate = 60;

export const metadata: Metadata = pageMetadata('/aloqa', 'Aloqa', '51-sonli maktabning manzili va aloqa ma’lumotlari. Maktab ma’muriyatiga murojaat yuboring.', 'Maktab manzili, aloqa ma’lumotlari va murojaat formasi.');

export default async function ContactPage() {
  const school = await safeGet<SchoolProfile>('/school/');
  const info = [
    { label: 'Manzil', value: school?.address, Icon: MapPin },
    { label: 'Telefon', value: school?.phone, Icon: Phone },
    { label: 'Elektron pochta', value: school?.email, Icon: Mail },
    { label: 'Qabul vaqti', value: school?.working_hours, Icon: Clock },
  ].filter((i) => i.value);
  const geo = schoolGeo(school);

  return (
    <div>
      {absoluteSiteUrl('/aloqa') && <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [ { "@type": "ListItem", position: 1, name: 'Bosh sahifa', item: absoluteSiteUrl('/') }, { "@type": "ListItem", position: 2, name: 'Aloqa', item: absoluteSiteUrl('/aloqa') } ] }} />}
      <PageBanner crumb="Aloqa" title="Aloqa" text="Keling, qo‘ng‘iroq qiling yoki yozing — doim aloqadamiz." />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6">
        {!school && <EmptyState kind="error" />}
        {school && info.length === 0 && <EmptyState icon={Phone} title="Aloqa ma’lumotlari yo‘q" text="Telefon va manzil hozircha kiritilmagan. Quyidagi forma orqali murojaat qilishingiz mumkin." />}
        {info.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {info.map(({ label, value, Icon }) => (
              <div key={label} className="card border-t-4 border-t-brand-600 p-5 transition hover:border-t-lime">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[.16em] text-muted">{label}</p>
                <p className="mt-1 font-bold leading-snug">{label === 'Telefon' ? <a href={`tel:${value?.replace(/[^+\d]/g, '')}`}>{value}</a> : label === 'Elektron pochta' ? <a href={`mailto:${value}`}>{value}</a> : label === 'Manzil' ? <a href={geo.linkUrl} target="_blank" rel="noreferrer">{value}</a> : value}</p>
              </div>
            ))}
          </div>
        )}
        <div>
          <SectionHead className="mb-12" eyebrow="Murojaat" title="Direktorga murojaat" text="Formani to‘ldiring — maktab ma’muriyati siz bilan bog‘lanadi." />
          <div className="grid items-stretch gap-6 lg:grid-cols-2">
            <SchoolMap school={school} className="h-full" />
            <ContactForm className="h-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
