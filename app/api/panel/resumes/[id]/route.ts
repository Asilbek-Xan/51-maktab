import { NextRequest } from 'next/server';
import { COOKIE } from '@/lib/panel';
import { PANEL_API_URL } from '@/lib/panel-server';
import { downloadResume } from '@/lib/resume-store';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const token = request.cookies.get(COOKIE)?.value;
  if (!token || !/^[1-9]\d*$/.test(params.id)) return new Response(null, { status: 401 });
  const teacher = await fetch(`${PANEL_API_URL}/teachers/${params.id}/`, {
    headers: { Authorization: `Token ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  return teacher.ok ? downloadResume(params.id) : new Response(null, { status: 403 });
}
