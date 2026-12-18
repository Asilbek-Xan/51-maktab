'use client';
import { toast, requestMessage, showInvalidField } from '@/components/Toasts';
import { useRouter } from 'next/navigation';
import { initials } from '@/lib/person';
import { readResume, writeResume } from '@/lib/resume';
import { teacherFields } from '@/lib/teacher-import';
import ResumeEditor from './ResumeEditor';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, Check, Loader2 } from 'lucide-react';
import type { Resource, Field } from '@/lib/panel';
import { mediaUrl, teacherPhotoUrl } from '@/lib/api';

type Row = Record<string, any>;
/** Proxy oxiridagi "/" ni o'zi qo'shadi; "/" bilan so'ralsa Next 308-redirect qilib, har so'rov ikki barobar sekinlashardi. */
const api = (path: string) => `/api/panel/${path.replace(/\/+(?=\?|$)/, '')}`;

/**
 * Vercel bitta so'rovda 4.5 MB dan ko'p qabul qilmaydi (localhost'da bunday cheklov yo'q).
 * Shuning uchun katta rasmni brauzerning o'zida kichraytiramiz: eng uzun tomoni 1920px, JPEG 85%.
 */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  const keepPng = file.type === 'image/png';
  if (file.size <= (keepPng ? 2 : 1.5) * 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d')!;
    if (!keepPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const type = keepPng ? 'image/png' : 'image/jpeg';
    bitmap.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
    if (!blob || blob.size >= file.size) return file;
    const name = keepPng ? file.name : file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type });
  } catch { return file; }
}

function saveMessage(status: number, data: unknown, resource: Resource) {
  if (status === 400 && data && typeof data === 'object') {
    const field = resource.fields.find(f => Object.hasOwn(data, f.name));
    if (field) return `«${field.label}» maydonini tekshirib, qayta saqlang.`;
    return 'Ma’lumotlarni tekshiring. Majburiy maydonlarni to‘ldirib, qayta saqlang.';
  }
  return requestMessage(status, 'O‘zgarishlar saqlanmadi. Birozdan so‘ng qayta urinib ko‘ring.');
}

function useExpiredSession() {
  const router = useRouter();
  return useCallback(() => {
    toast(requestMessage(401, ''), 'info');
    router.replace('/admin/login');
  }, [router]);
}

function StaffPhoto({ src, name, large = false }: { src: string | null; name?: string; large?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const size = large ? 'h-16 w-16 rounded-2xl text-lg' : 'h-10 w-10 rounded-xl text-sm';
  if (src && failed !== src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} className={`${size} shrink-0 object-cover`} />;
  }
  return <span aria-hidden="true" className={`${size} flex shrink-0 items-center justify-center bg-brand-50 font-extrabold text-brand-700`}>
    {initials(name || '') || '—'}
  </span>;
}

function cell(row: Row, c: Resource['columns'][number]) {
  const v = row[c.name];
  if (c.name === 'photo') return <StaffPhoto name={row.full_name} src={teacherPhotoUrl(v)} />;
  if (c.kind === 'image') { const u = mediaUrl(row.thumbnail || v); return u ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={u} alt="" loading="lazy" className="h-10 w-10 rounded-xl object-cover" /> : <span className="block h-10 w-10 rounded-xl bg-slate-100" />; }
  if (c.kind === 'bool') return v ? <Check className="h-4 w-4 text-emerald-600" /> : <span className="text-slate-300">—</span>;
  if (c.kind === 'date') return v ? new Date(v).toLocaleDateString('uz-UZ') : '—';
  const s = v == null || v === '' ? '—' : typeof v === 'object' ? String(v.full_name ?? v.name ?? v.title ?? v.id) : String(v);
  return <span className="line-clamp-2">{s}</span>;
}

/**
 * Django modelidagi "saytda ko'rsatish" belgisi (nomi loyihaga qarab farq qiladi).
 * Panel API qaytargan yozuvlardan avtomatik aniqlanadi va formaga qo'shiladi.
 */
const VISIBILITY_KEYS = ['is_published', 'is_active', 'is_visible', 'is_public', 'published', 'active', 'visible', 'show_on_site'];
const tracksSite = (resource: Resource) => !resource.singleton && !resource.readOnly;

function hiddenReason(row: Row, visKeys: string[]): string {
  const off = visKeys.find((k) => row[k] === false);
  if (off) return 'Saytda ko‘rsatish o‘chirilgan';
  if (row.published_at && new Date(row.published_at) > new Date()) return `E’lon vaqti: ${new Date(row.published_at).toLocaleString('uz-UZ')}`;
  return 'E’lon sozlamalarini tekshiring';
}

export default function ResourceManager({ resource }: { resource: Resource }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [single, setSingle] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const expired = useExpiredSession();
  const [publicIds, setPublicIds] = useState<Set<number> | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const load = useCallback(async () => {
    function showLoadError(status?: number) {
      const message = requestMessage(status, 'Ma’lumotlarni yuklab bo‘lmadi. Qayta urinib ko‘ring.');
      setError(message);
      toast(message, 'error');
    }
    setLoading(true); setError('');
    try {
      const [r, pub] = await Promise.all([
        fetch(api(`${resource.endpoint}/${resource.singleton ? '' : '?page_size=200'}`), { cache: 'no-store' }),
        tracksSite(resource) ? fetch(`/api/panel-public-ids/${resource.endpoint}`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null) : null,
      ]);
      if (r.status === 401) { expired(); return; }
      if (!r.ok) { showLoadError(r.status); return; }
      const d = await r.json();
      if (resource.singleton) setSingle(d);
      else {
        const list: Row[] = Array.isArray(d) ? d : d.results ?? [];
        setRows(list);
        // o'chirilgan yozuvlarni tanlovdan olib tashlaymiz
        setSelected((p) => new Set(list.filter((x) => p.has(x.id)).map((x) => x.id)));
      }
      setPublicIds(Array.isArray(pub?.ids) ? new Set(pub.ids) : null);
    } catch { showLoadError(); }
    finally { setLoading(false); }
  }, [resource, expired]);

  // Panel API qaytargan, lekin formada yo'q "ko'rsatish" belgilarini topamiz
  const visKeys = useMemo(() => {
    if (!tracksSite(resource)) return [];
    if (resource.visibilityField) return [resource.visibilityField];
    const names = new Set(resource.fields.map((f) => f.name));
    return VISIBILITY_KEYS.filter((k) => !names.has(k) && rows.some((row) => typeof row[k] === 'boolean'));
  }, [rows, resource]);
  const formResource = useMemo<Resource>(() => ({
    ...resource,
    fields: [...resource.fields, ...visKeys.map((k) => ({ name: k, label: 'Saytda ko‘rsatish', type: 'checkbox' as const, hint: 'Yoqilsa, yozuv saytda ko‘rinadi.' }))],
  }), [resource, visKeys]);
  const hiddenCount = publicIds ? rows.filter((row) => !publicIds.has(row.id)).length : 0;

  async function publish(row: Row) {
    const key = visKeys.find((k) => row[k] === false);
    if (!key) return;
    const fd = new FormData(); fd.append(key, 'true');
    try {
      const r = await fetch(api(`${resource.endpoint}/${row.id}/`), { method: 'PATCH', body: fd });
      if (r.status === 401) { expired(); return; }
      if (!r.ok) {
        toast(requestMessage(r.status, 'Yozuvni saytga chiqarib bo‘lmadi. Qayta urinib ko‘ring.'), 'error');
        return;
      }
      toast('Yozuv saytga chiqarildi.');
      load();
    } catch {
      toast(requestMessage(undefined, ''), 'error');
    }
  }

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (resource.key !== 'messages') return;
    window.addEventListener('panel:new-messages', load);
    return () => window.removeEventListener('panel:new-messages', load);
  }, [resource.key, load]);

  // Tavsiya etilgan rasm (masalan, xodim rasmi) qo'yilmagan yozuvlar — namunaviy demo_ rasmlar ham "yo'q" hisoblanadi
  const photoField = resource.fields.find((f) => f.type === 'image' && f.recommendText);
  const hasPhoto = (row: Row) => !!(photoField && teacherPhotoUrl(row[photoField.name]));
  const noPhotoCount = photoField ? rows.filter((row) => !hasPhoto(row)).length : 0;
  const afterSave = (d: Row) => {
    if (photoField && !hasPhoto(d)) toast(`Saqlandi. ${photoField.recommendText}`, 'info', 6500);
    else toast('Ma’lumotlar saqlandi.');
  };

  // Ro'yxatda ba'zi maydonlar bo'lmasligi mumkin — tahrirlashdan oldin to'liq yozuvni olamiz.
  const [opening, setOpening] = useState<number | null>(null);
  async function openEdit(row: Row) {
    setOpening(row.id);
    try {
      const r = await fetch(api(`${resource.endpoint}/${row.id}/`), { cache: 'no-store' });
      if (r.status === 401) { expired(); return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setEditing({ ...row, ...(await r.json()) });
    } catch {
      toast('Yozuvni yuklab bo‘lmadi. Qayta urinib ko‘ring.', 'error');
    } finally {
      setOpening(null);
    }
  }

  async function remove(row: Row) {
    if (!confirm(`“${row[resource.titleField] ?? row.id}” o‘chirilsinmi?`)) return;
    try {
      const r = await fetch(api(`${resource.endpoint}/${row.id}/`), { method: 'DELETE' });
      if (r.status === 401) { expired(); return; }
      if (r.ok || r.status === 204) { setRows((p) => p.filter((x) => x.id !== row.id)); toast('Yozuv o‘chirildi.'); load(); }
      else toast(requestMessage(r.status, 'Yozuvni o‘chirib bo‘lmadi. Qayta urinib ko‘ring.'), 'error');
    } catch { toast(requestMessage(undefined, ''), 'error'); }
  }

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = selected.size > 0 && !allSelected;
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));
  const toggleOne = (id: number) => setSelected((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const selectedRows = rows.filter((r) => selected.has(r.id));
  const publishable = selectedRows.filter((r) => visKeys.some((k) => r[k] === false));

  /** So'rovlarni 4 tadan parallel yuboradi; muvaffaqiyatsizlar sonini qaytaradi */
  async function runBulk(items: Row[], fn: (row: Row) => Promise<Response>) {
    let failed = 0;
    for (let i = 0; i < items.length; i += 4) {
      const res = await Promise.all(items.slice(i, i + 4).map((row) => fn(row).catch(() => null)));
      if (res.some((r) => r?.status === 401)) { expired(); return -1; }
      failed += res.filter((r) => !r || !(r.ok || r.status === 204)).length;
    }
    return failed;
  }

  async function bulkRemove() {
    const items = selectedRows;
    if (!items.length || !confirm(`Tanlangan ${items.length} ta yozuv o‘chirilsinmi? Bu amalni ortga qaytarib bo‘lmaydi.`)) return;
    setBulkBusy(true);
    const failed = await runBulk(items, (row) => fetch(api(`${resource.endpoint}/${row.id}/`), { method: 'DELETE' }));
    setBulkBusy(false);
    if (failed < 0) return;
    toast(failed ? `${items.length - failed} ta o‘chirildi, ${failed} tasini o‘chirib bo‘lmadi` : `${items.length} ta yozuv o‘chirildi`, failed ? 'error' : 'success');
    setSelected(new Set()); load();
  }

  async function bulkPublish() {
    const items = publishable;
    if (!items.length) return;
    setBulkBusy(true);
    const failed = await runBulk(items, (row) => {
      const fd = new FormData(); fd.append(visKeys.find((k) => row[k] === false)!, 'true');
      return fetch(api(`${resource.endpoint}/${row.id}/`), { method: 'PATCH', body: fd });
    });
    setBulkBusy(false);
    if (failed < 0) return;
    toast(failed ? `${items.length - failed} ta chiqarildi, ${failed} tasini chiqarib bo‘lmadi` : `${items.length} ta yozuv saytga chiqarildi`, failed ? 'error' : 'success');
    setSelected(new Set()); load();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{resource.title}</h1>
        {!resource.readOnly && !resource.singleton && <button onClick={() => setEditing('new')} className="btn-primary"><Plus className="h-4 w-4" /> Qo‘shish</button>}
      </div>

      {error && <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">{error} <button onClick={load} className="underline">Qayta yuklash</button></p>}
      {!loading && noPhotoCount > 0 && (
        <p className="rounded-2xl bg-sky-50 p-4 text-sm font-semibold text-sky-800">
          {noPhotoCount} ta {resource.single}da rasm yo‘q — saytda ularning o‘rnida ism-familiya bosh harflari ko‘rinadi.
          Rasm qo‘shish uchun ✎ (tahrirlash) tugmasini bosing.
        </p>
      )}
      {!loading && hiddenCount > 0 && (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
          {hiddenCount} ta yozuv saytda ko‘rinmayapti.{' '}
          {visKeys.length ? 'Ularni “Saytga chiqarish” tugmasi bilan yoki tahrirlashda “Saytda ko‘rsatish” belgisini yoqib chiqaring.' : 'E’lon sanasi va ko‘rinish sozlamalarini tekshiring.'}
        </p>
      )}
      {!loading && !resource.singleton && selected.size > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center gap-3 rounded-2xl bg-ink px-5 py-3 text-sm text-white shadow-lg lg:top-4">
          <span className="font-bold">{selected.size} ta tanlandi</span>
          <button onClick={() => setSelected(new Set())} className="text-white/70 hover:text-white hover:underline">Bekor qilish</button>
          <div className="ml-auto flex flex-wrap gap-2">
            {publishable.length > 0 && (
              <button onClick={bulkPublish} disabled={bulkBusy} className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 font-bold hover:bg-white/25 disabled:opacity-60"><Check className="h-4 w-4" /> Saytga chiqarish ({publishable.length})</button>
            )}
            <button onClick={bulkRemove} disabled={bulkBusy} className="flex items-center gap-1.5 rounded-xl bg-red-500 px-3.5 py-2 font-bold hover:bg-red-600 disabled:opacity-60">
              {bulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} O‘chirish ({selected.size})
            </button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="flex justify-center p-16 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : error ? null : resource.singleton ? (
        single && <RecordForm resource={resource} initial={single} inline onSaved={(d) => { setSingle(d); toast('Ma’lumotlar saqlandi.'); }} />
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <th className="w-12 py-3.5 pl-5 pr-1">
                <input type="checkbox" checked={allSelected} disabled={rows.length === 0} ref={(el) => { if (el) el.indeterminate = someSelected; }} onChange={toggleAll} aria-label="Hammasini belgilash" title="Hammasini belgilash" className="panel-check" />
              </th>
              {resource.columns.map((c) => <th key={c.name} className="px-5 py-3.5 font-bold">{c.label}</th>)}{publicIds && <th className="px-5 py-3.5 font-bold">Saytda</th>}<th className="w-28 px-5 py-3.5" />
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={resource.columns.length + 3} className="p-10 text-center"><p className="font-extrabold text-ink">Ma’lumot yo‘q</p><p className="mt-1 text-sm text-slate-400">{resource.readOnly ? 'Hozircha murojaat kelmagan.' : 'Hozircha yozuv kiritilmagan. “Qo‘shish” tugmasi bilan birinchisini qo‘shing.'}</p></td></tr>}
              {rows.map((row) => (
                <tr key={row.id} className={`border-b border-slate-50 last:border-0 ${selected.has(row.id) ? 'bg-brand-50/60' : 'hover:bg-slate-50/60'}`}>
                  <td className="py-3 pl-5 pr-1"><input type="checkbox" checked={selected.has(row.id)} onChange={() => toggleOne(row.id)} aria-label="Belgilash" className="panel-check" /></td>
                  {resource.columns.map((c) => <td key={c.name} className="max-w-xs px-5 py-3">{cell(row, c)}</td>)}
                  {publicIds && <td className="px-5 py-3">
                    {publicIds.has(row.id)
                      ? <Check className="h-4 w-4 text-emerald-600" aria-label="Saytda ko‘rinadi" />
                      : <div className="space-y-1">
                          <span className="inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800" title={hiddenReason(row, visKeys)}>Ko‘rinmaydi</span>
                          {visKeys.some((k) => row[k] === false)
                            ? <button onClick={() => publish(row)} className="block whitespace-nowrap text-xs font-bold text-brand-700 hover:underline">Saytga chiqarish</button>
                            : <span className="block max-w-[10rem] text-xs text-slate-400">{hiddenReason(row, visKeys)}</span>}
                        </div>}
                  </td>}
                  <td className="px-5 py-3"><div className="flex justify-end gap-1">
                    <button onClick={() => openEdit(row)} disabled={opening === row.id} aria-label="Ochish" className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-700">{opening === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}</button>
                    <button onClick={() => remove(row)} aria-label="O‘chirish" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:p-10" onClick={() => setEditing(null)}>
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">{editing === 'new' ? `Yangi ${resource.single}` : resource.readOnly ? 'Murojaat' : `Tahrirlash`}</h2>
              <button onClick={() => setEditing(null)} aria-label="Yopish" className="rounded-full p-2 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <RecordForm resource={formResource} initial={editing === 'new' ? null : editing} onSaved={(d) => { setEditing(null); afterSave(d); load(); }} />
          </div>
        </div>
      )}
    </div>
  );
}

function RecordForm({ resource, initial, inline, onSaved }: { resource: Resource; initial: Row | null; inline?: boolean; onSaved: (d: Row) => void }) {
  // Bog'langan yozuv {id, full_name} ko'rinishida keladi — formada faqat id saqlanadi
  const norm = (v: any) => (v && typeof v === 'object' && 'id' in v ? String(v.id) : typeof v === 'number' ? String(v) : v);
  // "Saytda ko'rsatish" yangi yozuvda yoqilgan turadi (aks holda backend uni yashirin saqlaydi)
  const isVisibility = (name: string) => name === resource.visibilityField || VISIBILITY_KEYS.includes(name);
  const defaults = useMemo<Row>(() => Object.fromEntries(resource.fields.map((f) => [f.name, norm(initial?.[f.name]) ?? (f.type === 'checkbox' ? isVisibility(f.name) : '')])), [resource, initial]);
  const teacher = resource.key === 'teachers';
  const [importMode, switchMode] = useState(teacher && !initial);
  const [manual, setManual] = useState<Row>(defaults);
  const [imported, setImported] = useState<Row>(defaults);
  const [attachment, setAttachment] = useState<File | null>();
  const [checking, setChecking] = useState(false);
  const [editable, setEditable] = useState<string[]>([]);
  const values = importMode ? imported : manual;
  const setValues = importMode ? setImported : setManual;
  const resume = importMode ? attachment : undefined;
  const canSave = !importMode || (!checking && attachment !== undefined);
  const onResume = useCallback((file: File | null | undefined, content = '') => {
    setAttachment(file);
    const next = { ...defaults, ...teacherFields(content, resource.fields) };
    setEditable(resource.fields.filter(f => f.required && !next[f.name]).map(f => f.name));
    setImported(next);
  }, [defaults, resource.fields]);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [busy, setBusy] = useState(false);
  const expired = useExpiredSession();
  const set = (n: string, v: any) => setValues((p) => ({ ...p, [n]: v }));

  // relation maydonlari uchun variantlarni yuklash (masalan, ustozlar)
  const [relOptions, setRelOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  useEffect(() => {
    resource.fields.filter((f) => f.relation).forEach(async (f) => {
      try {
        const r = await fetch(api(`${f.relation!.endpoint}/?page_size=200`), { cache: 'no-store' });
        if (r.status === 401) { expired(); return; }
        if (!r.ok) throw new Error();
        const d = await r.json();
        const list: Row[] = Array.isArray(d) ? d : d.results ?? [];
        setRelOptions((p) => ({ ...p, [f.name]: list.map((x) => ({ value: String(x.id), label: String(x[f.relation!.labelField] ?? x.id) })) }));
      } catch { toast(`«${f.label}» ro‘yxatini yuklab bo‘lmadi. Oynani qayta oching.`, 'error'); }
    });
  }, [resource, expired]);
  const formField = (f: Field): Field => {
    if (f.relation) return { ...f, options: relOptions[f.name] ?? [] };
    if (f.type === 'image' && initial && f.required) return { ...f, required: false };
    return f;
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (resource.readOnly || busy || !canSave) return;
    setBusy(true);
    const isNew = !initial?.id && !resource.singleton;
    const fd = new FormData();
    resource.fields.forEach((f) => {
      if (f.type === 'image') { if (!importMode && files[f.name]) fd.append(f.name, files[f.name]); return; }
      const v = values[f.name];
      const empty = v === '' || v == null;
      const hadValue = initial?.[f.name] !== '' && initial?.[f.name] != null;
      if (f.type === 'checkbox') fd.append(f.name, v ? 'true' : 'false');
      else if (!empty) fd.append(f.name, String(v).trim());
      // Tahrirlashda maydon tozalansa — bo'sh qiymat yuboramiz, aks holda eski matn qolib ketardi.
      else if (!isNew && hadValue) fd.append(f.name, '');
    });
    if (resource.key === 'teachers') {
      const { text, link } = readResume(values.bio ?? '');
      fd.set('bio', resume === undefined ? writeResume(text, link) : text.trim());
      if (resume) fd.set('resume_file', resume);
      if (resume === null) fd.set('remove_resume', '1');
    }
    const url = resource.singleton ? `${resource.endpoint}/` : isNew ? `${resource.endpoint}/` : `${resource.endpoint}/${initial!.id}/`;
    const totalSize = (resume?.size ?? 0) + (importMode ? 0 : Object.values(files).reduce((s, f) => s + f.size, 0));
    if (totalSize > MAX_UPLOAD_BYTES) { toast(`Fayllar hajmi juda katta (${(totalSize / 1024 / 1024).toFixed(1)} MB). Jami 4 MB gacha fayl tanlang.`, 'error'); setBusy(false); return; }
    try {
      const r = await fetch(api(url), { method: isNew ? 'POST' : 'PATCH', body: fd });
      if (r.status === 401) { expired(); return; }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { toast(saveMessage(r.status, d, resource), 'error'); setBusy(false); return; }
      onSaved(d);
    } catch { toast(requestMessage(undefined, ''), 'error'); }
    setBusy(false);
  }

  const ro = resource.readOnly;
  function input(f: Field) {
    const bio = teacher && f.name === 'bio' ? readResume(values.bio ?? '') : null;
    return <FieldInput key={f.name} staffName={values.full_name} f={bio ? { ...f, label: 'Kasbiy ma’lumot (ixtiyoriy)' } : formField(f)}
      value={bio ? bio.text : values[f.name]} current={initial?.[f.name]} file={files[f.name]}
      disabled={ro || busy} onChange={v => set(f.name, bio ? writeResume(v, bio.link) : v)}
      onFile={async (file) => {
        const small = await shrinkImage(file);
        setFiles(p => ({ ...p, [f.name]: small }));
      }} wide={inline && f.type === 'textarea'} />;
  }
  return (
    <form onInvalidCapture={showInvalidField} onSubmit={submit} className={`space-y-4 ${inline ? 'rounded-3xl bg-white p-6 shadow-sm sm:p-8' : ''}`}>
      {teacher && <>
        <div role="group" aria-label="Ma’lumot kiritish usuli" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
          {[true, false].map(mode => <button key={String(mode)} type="button" disabled={busy}
            aria-pressed={importMode === mode} onClick={() => { switchMode(mode); }}
            className="rounded-xl px-3 py-3 text-sm font-bold transition aria-pressed:bg-brand-700 aria-pressed:text-white">
            {mode ? 'Rezyumedan' : 'Qo‘lda'}
          </button>)}
        </div>
        <div hidden={!importMode}>
          <ResumeEditor id={initial?.id} link={readResume(initial?.bio ?? '').link}
            disabled={ro || busy || !importMode} onFile={onResume} onChecking={setChecking} />
        </div>
      </>}
      {!importMode ? <div className={inline ? 'grid gap-4 sm:grid-cols-2' : 'space-y-4'}>
        {resource.fields.map(input)}
      </div> : checking ? <p role="status" className="text-sm">Rezyume tekshirilmoqda…</p> :
        resume ? <div className="space-y-3">
          <p className="text-sm font-bold">Ma’lumotlarni tekshiring. Bo‘sh qolgan majburiy maydonlarni to‘ldiring.</p>
          {resource.fields.map(f => {
            if (f.type === 'image' || f.name === 'bio') return null;
            if (f.type === 'checkbox') return input(f);
            const value = values[f.name];
            if (editable.includes(f.name)) return input(f);
            const label = f.options?.find(o => o.value === value)?.label ?? value;
            return <div key={f.name} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="text-slate-600">{f.label}</span>
              <strong className="break-words">{label || '—'}</strong>
              <button type="button" onClick={() => setEditable(prev => [...prev, f.name])} className="ml-auto text-xs font-bold text-brand-700">
                {value ? 'Tahrirlash' : 'Qo‘shish'}
              </button>
            </div>;
          })}
        </div> : null}
      {!ro && <button disabled={busy || !canSave} className="btn-primary rounded-xl disabled:opacity-60">{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>}
    </form>
  );
}

function FieldInput({ staffName, f, value, current, file, disabled, onChange, onFile, wide }: { staffName?: string; f: Field; value: any; current: any; file?: File; disabled?: boolean; onChange: (v: any) => void; onFile: (f: File) => void; wide?: boolean }) {
  // Tanlangan rasm uchun vaqtinchalik URL — har renderda yangisi yaratilib, xotira to'lib ketmasin
  const [filePreview, setFilePreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setFilePreview(null); return; }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const label = <span className="mb-1.5 block text-sm font-bold">{f.label}{f.required && <span className="text-red-500"> *</span>}</span>;
  const wrap = (child: React.ReactNode) => <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>{label}{child}{f.hint && <span className="mt-1 block text-xs text-slate-400">{f.hint}</span>}</label>;
  if (f.type === 'checkbox') return <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={!!value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="panel-check" /> {f.label}</label>;
  if (f.type === 'textarea') return wrap(<textarea rows={4} value={value ?? ''} disabled={disabled} required={f.required} onChange={(e) => onChange(e.target.value)} className="field resize-y" />);
  if (f.type === 'select') {
    // Backend'dan ro'yxatda yo'q eski qiymat kelsa ham yo'qolib ketmasin
    const known = !value || f.options?.some((o) => o.value === value);
    return wrap(<select value={value ?? ''} disabled={disabled} required={f.required} onChange={(e) => onChange(e.target.value)} className="field">
      <option value="" disabled={f.required}>{f.emptyLabel ?? '— Tanlang —'}</option>
      {!known && <option value={value}>{String(value)}</option>}
      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>);
  }
  if (f.type === 'number') {
    // Faqat raqam: harf, minus, nuqta, "e" kiritilmaydi
    return wrap(<input type="text" inputMode="numeric" pattern="\d*" value={value ?? ''} disabled={disabled} required={f.required}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (!digits) return onChange('');
        const n = Number(digits);
        onChange(String(f.max != null ? Math.min(n, f.max) : n));
      }}
      onBlur={() => { if (value !== '' && value != null && f.min != null && Number(value) < f.min) onChange(String(f.min)); }}
      placeholder={f.min != null && f.max != null ? `${f.min}–${f.max}` : undefined}
      className="field" />);
  }
  if (f.type === 'image') {
    const preview = filePreview ?? mediaUrl(current);
    return wrap(<div className="flex items-center gap-4">
      {f.name === 'photo' ? <StaffPhoto large name={staffName} src={filePreview ?? teacherPhotoUrl(current)} /> : preview ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="" className="h-16 w-16 rounded-2xl object-cover" /> : <span className="h-16 w-16 rounded-2xl bg-slate-100" />}
      <input type="file" accept="image/*" required={f.required} disabled={disabled} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-bold file:text-brand-700 hover:file:bg-brand-100" />
    </div>);
  }
  return wrap(<input type={f.type} value={value ?? ''} disabled={disabled} required={f.required} onChange={(e) => onChange(e.target.value)} className="field" />);
}
