'use client';
import { toast } from '@/components/Toasts';

import { useEffect, useState } from 'react';
import { inspectResume } from '@/lib/resume-file';
import { pdfText } from '@/lib/pdf-text';

export default function ResumeEditor({ link, disabled, id, onFile, onChecking }: {
  link: string; disabled?: boolean; id?: number;
  onChecking: (checking: boolean) => void;
  onFile: (file: File | null | undefined, text?: string) => void;
}) {
  const [file, choose] = useState<File>();
  const [saved, setSaved] = useState('');
  const [removed, remove] = useState(false);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    const url = '/api/panel/resumes/' + id;
    fetch(url, { method: 'HEAD', cache: 'no-store' }).then(r => {
      if (r.ok) setSaved(url);
    }).catch(() => {});
  }, [id]);
  useEffect(() => {
    if (!file) return;
    let active = true;
    const controller = new AbortController();
    let url = '';
    inspectResume(file).then(async ({ xml }) => {
      if (!active) return;
      let content = '';
      if (xml) {
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        if (doc.querySelector('parsererror')) throw Error('Word hujjatini o‘qib bo‘lmadi.');
        content = Array.from(doc.getElementsByTagNameNS('*', 'p'), p => p.textContent).join('\n');
        setPreview(content.trim() || 'Matn topilmadi. Rasmlarni ko‘rsatish uchun PDF tanlang.');
      } else {
        url = URL.createObjectURL(file.slice(0, file.size, 'application/pdf'));
        setPreview(url);
        content = await pdfText(file, controller.signal).catch(() => '');
        if (!active) return;
      }
      toast(content.trim() ? 'Rezyume o‘qildi. Saqlashdan oldin ma’lumotlarni tekshiring.'
        : 'Fayl biriktirildi. Matn topilmadi, maydonlarni qo‘lda to‘ldiring.', content.trim() ? 'success' : 'info', 6000);
      onFile(file, content); onChecking(false);
    }).catch(() => { if (active) {
      onChecking(false);
      const message = 'Faylni o‘qib bo‘lmadi. 4 MB gacha PDF yoki DOCX tanlang.';
      setError(message); toast(message, 'error');
    } });
    return () => { active = false; controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [file, onFile, onChecking]);

  const existing = saved || link;
  return <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4 sm:col-span-2">
    <legend className="px-2 font-bold">Ommaviy rezyume</legend>
    <p className="text-sm text-slate-600">Faqat xodim roziligi bilan joylang. Shaxsiy telefon, uy manzili va pasport ma’lumotlarini kiritmang.</p>
    {existing && !file && <div className="flex flex-wrap gap-3 text-sm">
      <a href={existing} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">Saqlangan rezyumeni ochish ↗</a>
      <button type="button" onClick={() => { remove(!removed); onFile(removed ? undefined : null); }}>
        {removed ? 'O‘chirishni bekor qilish' : 'Faylni olib tashlash'}
      </button>
    </div>}
    <label className="block text-sm font-bold">Rezyume yuklash · PDF yoki Word (.docx)
      <input type="file" accept=".pdf,.docx" className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-brand-700"
        onChange={e => {
          const next = e.target.files?.[0];
          if (!next) return;
          e.target.value = '';
          onChecking(true); setError(''); remove(false); setPreview(''); onFile(undefined); choose(next);
        }} />
    </label>
    {file && <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
      <p className="break-all font-semibold">{file.name}</p>
      {error ? <p className="text-red-600">{error}</p> : !preview ? 'Tekshirilmoqda…' :
        <details>
          <summary className="cursor-pointer font-bold text-brand-700">Rezyumeni ko‘rish</summary>
          {/\.pdf$/i.test(file.name) ? <>
          <iframe title="Rezyumeni ko‘rish" src={preview} className="h-80 w-full rounded-lg" />
          <a className="text-brand-700 underline" href={preview} target="_blank" rel="noopener noreferrer">PDFni alohida ochish ↗</a>
        </> : <p className="max-h-72 overflow-auto whitespace-pre-wrap break-words">{preview}</p>}
        </details>}
      <button type="button" className="block font-bold text-red-600" onClick={() => {
        onChecking(false); choose(undefined); setError(''); setPreview(''); onFile(undefined);
      }}>Tanlovni bekor qilish</button>
    </div>}
    <p className="text-xs text-slate-500">Fayl hajmi 4 MB gacha. O‘zgarishlar faqat «Saqlash» bosilganda yuboriladi.</p>
  </fieldset>;
}
