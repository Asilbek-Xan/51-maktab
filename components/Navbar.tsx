import { safeGet, SchoolProfile } from '@/lib/api';
import SchoolLogo from './SchoolLogo';
import NavbarClient from './NavbarClient';

export default async function Navbar() {
  const school = await safeGet<SchoolProfile>('/school/');
  const name = school?.name || school?.short_name || '51-sonli maktab';
  return (
    <>
      <div className="bg-brand-900 px-4 py-2 font-mono text-[11px] uppercase tracking-[.14em] text-white/60 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden />
          <span className="font-bold text-white">O‘zbekiston Respublikasi</span>
          <span className="hidden sm:inline">Maktabgacha va maktab ta’limi vazirligi</span>
        </div>
      </div>
      <NavbarClient
        phone={school?.phone || ''}
        name={school?.short_name || name}
        subtitle={school?.district || 'Muzrabot tumani, Surxondaryo viloyati'}
        logo={<SchoolLogo src={school?.logo} alt={name} size={48} />}
      />
    </>
  );
}
