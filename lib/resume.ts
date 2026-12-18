// Django Teacher.bio matn ko‘rinishida saqlanadi. Eski tarjimai hollar ham o‘qiladi.


export function readResume(bio = '') {
  bio = bio.replace(/(?:^|\r?\n)Rezyume: \/51-rezyume\.pdf\s*$/i, '');
  const match = /(?:^|\r?\n)Rezyume: (https:\/\/\S+|\/api\/resumes\/\d+)\s*$/i.exec(bio);
  if (match) {
    if (match[1].startsWith('/api/resumes/')) return { text: bio.slice(0, match.index).trimEnd(), link: match[1] };
    try {
      const url = new URL(match[1]);
      if (!url.username && !url.password && url.protocol === 'https:') {
        return { text: bio.slice(0, match.index).trimEnd(), link: match[1] };
      }
    } catch { /* Noto‘g‘ri havolani oddiy matn sifatida qoldiramiz. */ }
  }
  return { text: bio, link: '' };
}

export function writeResume(text: string, link: string) {
  return link ? [text.trimEnd(), 'Rezyume: ' + link].filter(Boolean).join('\n') : text;
}
