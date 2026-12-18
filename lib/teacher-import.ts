import type { Field } from './panel';
import { norm } from './person';

export function teacherFields(text: string, fields: Field[]) {
  const lines = text.slice(0, 32000).split(/[\n\r]+/).map(s => s.trim()).filter(Boolean);
  const header = lines.slice(0, 8);
  const result: Record<string, string> = {};
  const nameLabel = /^(?:f\.?\s*i\.?\s*sh\.?|ism[- ]familiya|to‘liq ism)\s*[:–-]?\s+/i;
  const name = lines.find(line => nameLabel.test(line))?.replace(nameLabel, '') ??
    header.slice(0, 4).find(line =>
      /^(?:\p{Lu}[\p{L}‘’'ʻʼ-]+\s+){1,3}(?:\p{Lu}[\p{L}‘’'ʻʼ-]+|qizi|o‘g‘li)$/u.test(line) &&
      !/rezyume|namuna|malumot|tajriba|toifa|oqituvch|maktab|universitet|curriculum|bekiston|talim|mutaxassis/.test(norm(line)));
  if (name && name.length <= 120 && !/[0-9@]/.test(name)) result.full_name = name;
  const normalized = lines.map(norm);
  const role = normalized.find(s => /^lavozim/.test(s)) ??
    header.map(norm).find(s => /oqituvchi|direktor|psixolog|kutubxonachi|logoped/.test(s)) ?? '';
  function match(key: string, source: string) {
    const options = fields.find(f => f.name === key)?.options ?? [];
    const found = options.filter(o => (' ' + source.replace(/[^\p{L}\d]+/gu, ' ') + ' ')
      .includes(' ' + norm(o.label).replace(/[^\p{L}\d]+/gu, ' ').trim() + ' '));
    if (found.length === 1) result[key] = found[0].value;
  }
  match('position', role);
  if (!result.position && /oqituvchi/.test(role)) result.position = "Fan o'qituvchisi";
  match('subject', normalized.find(s => /^(?:fan[i]?|mutaxassisligi)\s*[:–-]/.test(s)) ?? role);
  if (!result.subject && role.includes('boshlangich sinf')) result.subject = "Boshlang'ich ta'lim";
  const category = normalized.find(s => /^(?:malaka )?toifa/.test(s)) ??
    normalized.find(s => /(?:oliy|birinchi|ikkinchi) toifa|\bmutaxassis\b/.test(s));
  if (category) {
    match('category', category);
    const level = category.match(/\b(oliy|birinchi|ikkinchi)\b/);
    if (!result.category && level) result.category = level[1];
  }
  const years = normalized.join(' ').match(/\b(\d{1,2})\s*yil(?:lik)?\s+(?:ish )?(?:tajriba|staj)|(?:tajriba(?:si)?|staj[i]?)\s*[:–-]?\s*(\d{1,2})\s*yil/);
  if (years && Number(years[1] ?? years[2]) <= 70) result.experience_years = years[1] ?? years[2];
  return result;
}
