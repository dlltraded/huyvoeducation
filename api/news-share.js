// Serves /tin-tuc/:id with the post's own title, summary and cover in <head>,
// so Zalo, Facebook, Messenger and Google show a proper preview card.
// Link-preview crawlers do not run JavaScript, so the SPA's Helmet tags never reach them.
// Everything else on the page is the normal app (same index.html), which then hydrates as usual.

const SITE = 'https://www.huyvoeducation.vn';
// Code-based event articles (src/data/events.ts) — keep in sync with that file.
const STATIC_POSTS = {
  'sunrise-vip': {
    title: 'Đặc quyền VIP Member – Hồ bơi Sunrise: 999.000đ cho 365 ngày bơi',
    content: '<!-- summary: Thẻ VIP Member hồ bơi Sunrise giảm ngay 1.000.000đ: còn 999.000đ cho 365 ngày, mỗi ngày 1 lượt bơi, check-in bằng QR. Chỉ 300 thẻ thành viên sáng lập, ra mắt 11/01/2027. -->',
    cover_image: '/news/2026-12-sunrise-vip/cover.jpg',
    created_at: '2026-12-16T01:00:00Z',
  },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// Title is "Tiếng Việt || English"; previews use the Vietnamese part.
export const viTitle = (title) => String(title ?? '').split(' || ')[0].trim();

// Preview summary: an explicit <!-- summary: ... --> in the content if present,
// otherwise the first paragraph of the Vietnamese block (or the whole post), about 160 characters.
export const summary = (html, max = 160) => {
  let src = String(html ?? '');
  const own = src.match(/<!--\s*summary:\s*([\s\S]*?)-->/i);
  if (own) return decode(own[1]).replace(/\s+/g, ' ').trim();
  const vi = src.match(/<([a-z]+)[^>]*\slang=["']vi["'][^>]*>([\s\S]*?)<\/\1>\s*(?=<[a-z]+[^>]*\slang=["']en["']|$)/i);
  if (vi) src = vi[2];
  const firstP = src.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const text = decode((firstP ? firstP[1] : src).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : max).replace(/[\s,;:.–-]+$/, '') + '…';
};

const absolute = (url) => {
  if (!url) return `${SITE}/og-image.jpg`;
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const injectMeta = (html, post, id) => {
  const title = viTitle(post.title) || 'Tin tức Huy Võ Education';
  const desc = summary(post.content) || 'Tin tức và hoạt động của Huy Võ Education.';
  const image = absolute(post.cover_image);
  const tags = [
    `<title>${esc(title)} | Huy Võ Education</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<meta property="og:site_name" content="Huy Võ Education" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:alt" content="${esc(title)}" />`,
    `<meta property="og:locale" content="vi_VN" />`,
    post.created_at ? `<meta property="article:published_time" content="${esc(new Date(post.created_at).toISOString())}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
  ].filter(Boolean).join('\n    ');

  return html
    // Drop the site-wide defaults that would otherwise win or duplicate.
    .replace(/<meta property="og:(title|description|image|type)"[^>]*>\s*/g, '')
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace('</head>', `    ${tags}\n  </head>`);
};

export default async function handler(req, res) {
  const id = String(req.query?.id ?? '');
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const shell = await fetch(`${proto}://${req.headers.host}/index.html`).then((r) => r.text());

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    if (STATIC_POSTS[id]) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
      return res.status(200).send(injectMeta(shell, STATIC_POSTS[id], id));
    }
    if (!UUID.test(id)) throw new Error('bad id');
    const url = `${process.env.VITE_SUPABASE_URL}/rest/v1/news_posts?id=eq.${id}&is_published=eq.true&select=title,content,cover_image,created_at&limit=1`;
    const rows = await fetch(url, {
      headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}` },
    }).then((r) => (r.ok ? r.json() : []));
    if (!rows?.[0]) throw new Error('not found');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    return res.status(200).send(injectMeta(shell, rows[0], id));
  } catch {
    // Unknown or unpublished post: plain app shell; the page itself shows "not found".
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(200).send(shell);
  }
}
