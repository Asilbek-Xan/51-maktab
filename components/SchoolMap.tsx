import { MapPin, ArrowRight, Phone, Mail, Clock } from 'lucide-react';
import type { SchoolProfile } from '@/lib/api';
import { schoolGeo, SCHOOL_LOCATION } from '@/lib/site';

/**
 * Maktab xaritasi. `showContacts` — xarita ostida telefon, email va qabul vaqtini ham ko'rsatadi
 * (murojaat formasi yonida turganda qulay). `className` — tashqi joylashuv (masalan h-full).
 */
export default function SchoolMap({ school, title = 'Maktab joylashuvi', showContacts = false, className = '' }: {
  school?: SchoolProfile | null; title?: string; showContacts?: boolean; className?: string;
}) {
  const geo = schoolGeo(school);
  const address = school?.address || SCHOOL_LOCATION.address;
  const contacts = showContacts ? [
    { Icon: Phone, value: school?.phone, href: school?.phone ? `tel:${school.phone.replace(/[^+\d]/g, '')}` : undefined },
    { Icon: Mail, value: school?.email, href: school?.email ? `mailto:${school.email}` : undefined },
    { Icon: Clock, value: school?.working_hours, href: undefined },
  ].filter((c) => c.value) : [];
  return (
    <section aria-labelledby="school-map-title" className={`card flex flex-col overflow-hidden ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><MapPin className="h-5 w-5" /></div>
          <div>
            <h2 id="school-map-title" className="font-extrabold">{title}</h2>
            <p className="text-sm text-slate-500">{address}</p>
          </div>
        </div>
        <a href={geo.linkUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-brand-700">
          Google Maps’da ochish <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>
      <iframe
        title={`${address} — xaritada`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="min-h-80 w-full flex-1 border-0 bg-slate-100"
        src={geo.embedUrl}
      />
      {contacts.length > 0 && (
        <ul className="grid gap-3 p-5 sm:grid-cols-2 sm:px-6">
          {contacts.map(({ Icon, value, href }) => (
            <li key={value} className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-4 w-4" /></span>
              {href
                ? <a href={href} className="truncate text-sm font-bold hover:text-brand-700">{value}</a>
                : <span className="truncate text-sm font-bold">{value}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
