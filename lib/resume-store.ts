import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const root = join(process.cwd(), '.resumes');

function location(id: string) {
  if (!/^[1-9]\d*$/.test(id)) throw Error('Invalid teacher ID');
  return join(root, id);
}

export async function hasResume(id: string) {
  return stat(location(id)).then(s => s.isFile()).catch(() => false);
}

export async function stageResume(file: File) {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const temp = join(root, randomUUID());
  await writeFile(temp, new Uint8Array(await file.arrayBuffer()), { mode: 0o600, flag: 'wx' });
  return {
    commit: (id: string) => rename(temp, location(id)),
    discard: () => rm(temp, { force: true }),
  };
}

export const removeResume = (id: string) => rm(location(id), { force: true });

export async function downloadResume(id: string) {
  const data = await readFile(location(id)).catch(() => null);
  if (!data) return new Response(null, { status: 404 });
  const pdf = data[0] === 37;
  return new Response(new Uint8Array(data), { headers: {
    'Content-Type': pdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `${pdf ? 'inline' : 'attachment'}; filename="rezyume-${id}.${pdf ? 'pdf' : 'docx'}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } });
}
