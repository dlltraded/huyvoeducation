// Bilingual news posts without a schema change.
// Title: "Tiêu đề tiếng Việt || English title" (the part after " || " is English).
// Content: wrap each language in <div lang="vi">…</div> and <div lang="en">…</div>.
// Posts without these markers show unchanged in both languages.

export type Lang = 'vi' | 'en';

export const newsTitle = (title: string | null | undefined, lang: Lang): string => {
  const [vi, en] = (title ?? '').split(' || ');
  return (lang === 'en' && en?.trim()) ? en.trim() : (vi ?? '').trim();
};

