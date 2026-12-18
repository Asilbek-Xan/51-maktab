import { apiGet, type Paginated, type TeacherItem } from '@/lib/api';
import { downloadResume, hasResume } from '@/lib/resume-store';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params: { id } }: { params: { id: string } }) {
  const missing = new Response(null, { status: 404 });
  if (!/^[1-9]\d*$/.test(id) || !await hasResume(id)) return missing;
  // Only serve files for teachers still present in the public directory.
  try {
    let seen = 0;
    for (let page = 1; ; page++) {
      const data = await apiGet<Paginated<TeacherItem & { is_active?: boolean }>>(
        '/teachers/?page_size=100&page=' + page, 0);
      if (data.results.some(t => String(t.id) === id && t.is_active !== false)) return downloadResume(id);
      seen += data.results.length;
      if (!data.next || !data.results.length || seen >= data.count) return missing;
    }
  } catch {
    return new Response(null, { status: 503 });
  }
}
