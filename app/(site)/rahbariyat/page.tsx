import { hasResume } from '@/lib/resume-store';
import { readResume, writeResume } from '@/lib/resume';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Quote, UserRound } from 'lucide-react';
import Directory, { Resume } from '@/components/Directory';
import { norm } from '@/lib/person';
import PageBanner from '@/components/PageBanner';
import { safeGet, mediaUrl, teacherPhotoUrl, Paginated, SchoolProfile, TeacherItem } from '@/lib/api';
import JsonLd from '@/components/JsonLd';
import EmptyState from '@/components/EmptyState';
import { absoluteSiteUrl, pageMetadata } from '@/lib/site';

export const revalidate = 60;

export const metadata: Metadata = pageMetadata('/rahbariyat', 'Rahbariyat va pedagoglar', '51-sonli maktab rahbariyati va pedagog jamoasi bilan tanishing.', 'Maktab rahbariyati va pedagog jamoasi.');

export default async function LeadershipPage() {
  const [teachers, school] = await Promise.all([
    safeGet<Paginated<TeacherItem>>('/teachers/?page_size=100'),
    safeGet<SchoolProfile>('/school/'),
  ]);
  const records = new Map<number, TeacherItem>();
  let page = teachers;
  let number = 1;
  while (page) {
    const before = records.size;
    for (const teacher of page.results) records.set(teacher.id, teacher);
    if (!page.next || records.size === before || records.size >= page.count) break;
    page = await safeGet<Paginated<TeacherItem>>('/teachers/?page_size=100&page=' + ++number);
  }
  const all = Array.from(records.values(), ({ id, full_name, position, subject, category, category_label, experience_years, bio, photo }) => ({
    id, full_name, position, subject, category, category_label, experience_years, bio, photo: teacherPhotoUrl(photo),
  }));
  await Promise.all(all.map(async teacher => {
    if (await hasResume(String(teacher.id))) {
      teacher.bio = writeResume(readResume(teacher.bio ?? '').text, '/api/resumes/' + teacher.id);
    }
  }));
  const director = all.find(t => norm(t.full_name) === norm(school?.director_name));
  const dirPhoto = mediaUrl(school?.director_photo);

  return (
    <div>
      {absoluteSiteUrl('/rahbariyat') && <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [ { "@type": "ListItem", position: 1, name: 'Bosh sahifa', item: absoluteSiteUrl('/') }, { "@type": "ListItem", position: 2, name: 'Rahbariyat', item: absoluteSiteUrl('/rahbariyat') } ] }} />}
      <PageBanner crumb="Rahbariyat" title="Rahbariyat va jamoa" text="Maktab ma’muriyati va pedagog jamoamiz bilan tanishing." />
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6">
        {school?.director_name && (
          <section className="card flex flex-col gap-6 p-6 sm:flex-row sm:p-8">
            {dirPhoto
              ? <Image src={dirPhoto} alt={`Maktab direktori ${school.director_name}`} loading="lazy" width={160} height={160} sizes="160px" className="h-40 w-40 shrink-0 rounded-3xl bg-brand-50 object-contain" />
              : <div className="flex h-40 w-40 shrink-0 items-center justify-center rounded-3xl bg-brand-50 text-brand-500"><UserRound className="h-16 w-16" /></div>}
            <div>
              <p className="text-sm font-bold text-brand-700">Maktab direktori</p>
              <h2 className="mt-1 text-2xl font-extrabold">{school.director_name}</h2>
              <Resume bio={director?.bio} />
              {school.director_message && <p className="mt-4 flex gap-3 leading-relaxed text-slate-600"><Quote className="mt-1 h-5 w-5 shrink-0 text-yellow-500" /><span>{school.director_message}</span></p>}
            </div>
          </section>
        )}

        {!teachers ? (
          <EmptyState kind="error" />
        ) : all.length === 0 ? (
          <EmptyState icon={UserRound} title="Xodimlar yo‘q" text="Hozircha rahbariyat va pedagoglar haqida ma’lumot kiritilmagan." />
        ) : (
          <>
            {all.length < teachers.count && <p role="status">Xodimlar ro‘yxati qisman yuklandi.</p>}
            <Directory all={all} name={school?.director_name} />
          </>
        )}
      </div>
    </div>
  );
}
