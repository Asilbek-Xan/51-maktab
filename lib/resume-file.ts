export const maxResumeBytes = 4 * 1024 * 1024;
const invalid = 'Yaroqli PDF yoki Word (.docx) faylini tanlang.';

export async function inspectResume(file: File) {
  if (!file.size || file.size > maxResumeBytes) throw Error('Fayl bo‘sh yoki 4 MB dan katta.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const decode = (start: number, end: number) => new TextDecoder().decode(bytes.subarray(start, end));
  if (/\.pdf$/i.test(file.name) && decode(0, 5) === '%PDF-' && decode(-1024, bytes.length).includes('%%EOF')) {
    return { extension: 'pdf', xml: '' };
  }
  if (!/\.docx$/i.test(file.name) || decode(0, 2) !== 'PK') throw Error(invalid);
  // Read only the main document, without expanding attachments or following external links.
  const view = new DataView(bytes.buffer);
  const u16 = (i: number) => view.getUint16(i, true);
  const u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0) throw Error(invalid);
  let pos = u32(end + 16);
  let xml = '';
  for (let n = 0; n < u16(end + 10); n++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50) throw Error(invalid);
    const name = decode(pos + 46, pos + 46 + u16(pos + 28));
    if (/vbaProject\.bin$/i.test(name)) throw Error(invalid);
    if (name === 'word/document.xml') {
      const offset = u32(pos + 42);
      if (xml || offset + 30 > pos || u32(offset) !== 0x04034b50) throw Error(invalid);
      const start = offset + 30 + u16(offset + 26) + u16(offset + 28);
      const method = u16(pos + 10);
      if (![0, 8].includes(method) || start + u32(pos + 20) > pos) throw Error(invalid);
      const stream = file.slice(start, start + u32(pos + 20)).stream();
      const reader = (method ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream).getReader();
      const decoder = new TextDecoder();
      let size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 8 * 1024 * 1024) {
          await reader.cancel();
          throw Error('Word hujjati juda katta. PDF qilib saqlang.');
        }
        xml += decoder.decode(value, { stream: true });
      }
      xml += decoder.decode();
    }
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  if (!xml.includes('<w:document')) throw Error(invalid);
  return { extension: 'docx', xml };
}
