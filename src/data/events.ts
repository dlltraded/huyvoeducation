// Code-based event articles shown in "Hoạt động" alongside posts from the CMS.
// Each has its own landing page under /tin-tuc/<slug> and share preview
// (see api/news-share.js, which reads the same fields).

export interface EventArticle {
  slug: string;
  title: { vi: string; en: string };
  summary: { vi: string; en: string };
  cover: string;
  /** Optional tighter art for narrow placements (news list banner). */
  bannerArt?: string;
  publishedAt: string; // ISO date
}

export const EVENT_ARTICLES: EventArticle[] = [
  {
    slug: 'sunrise-vip',
    title: {
      vi: 'Đặc quyền VIP Member – Hồ bơi Sunrise: 999.000đ cho 365 ngày bơi',
      en: 'Sunrise VIP Member privileges: 999,000đ for 365 days of swimming',
    },
    summary: {
      vi: 'Thẻ VIP Member hồ bơi Sunrise giảm ngay 1.000.000đ: còn 999.000đ cho 365 ngày, mỗi ngày 1 lượt bơi, check-in bằng QR. Chỉ 300 thẻ thành viên sáng lập SR0001–SR0300, ra mắt 11/01/2027.',
      en: 'Save 1,000,000đ: 999,000đ for 365 days, one swim a day, QR check-in. Only 300 cards SR0001–SR0300, launching 11/01/2027. Reserve your number today.',
    },
    cover: '/news/2026-12-sunrise-vip/cover.jpg',
    bannerArt: '/news/2026-12-sunrise-vip/vip-card-front.jpg',
    publishedAt: '2026-12-16T08:00:00+07:00',
  },
];
