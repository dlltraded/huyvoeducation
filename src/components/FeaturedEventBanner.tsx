import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crown } from 'lucide-react';
import { EVENT_ARTICLES } from '../data/events';

/** Pinned promo card for code-based event articles (e.g. Sunrise VIP). */
export const FeaturedEventBanner = ({ t, className = '' }: { t: any; className?: string }) => {
  const ev = EVENT_ARTICLES[0];
  if (!ev) return null;
  return (
    <Link
      to={`/tin-tuc/${ev.slug}`}
      className={`group relative grid md:grid-cols-5 overflow-hidden rounded-3xl bg-[#14110D] text-white shadow-xl shadow-black/10 ${className}`}
    >
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#8A5A22] via-[#E1A255] to-[#8A5A22]" />
      <div className="md:col-span-2 aspect-[16/10] md:aspect-auto overflow-hidden bg-[linear-gradient(160deg,#EAE6DB,#DAD0C4)] flex items-center justify-center p-6">
        <img src={ev.bannerArt || ev.cover} alt={t(ev.title.vi, ev.title.en)} loading="lazy" className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-500" />
      </div>
      <div className="md:col-span-3 p-7 md:p-10 flex flex-col justify-center">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#E1A255] mb-3">
          <Crown size={14} className="text-[#E1A255]" /> {t('Đặc quyền VIP Member · Giữ số đến 10/01/2027', 'VIP Member · Reservations until 10/01/2027')}
        </p>
        <h2 className="font-heading font-semibold text-2xl md:text-3xl leading-snug mb-3 text-white">{t(ev.title.vi, ev.title.en)}</h2>
        <p className="text-white/75 leading-relaxed mb-6">{t(ev.summary.vi, ev.summary.en)}</p>
        <span className="inline-flex items-center gap-2 self-start bg-[#E1A255] text-[#14110D] font-heading font-bold px-6 py-3 rounded-full group-hover:bg-[#F1C68E] transition-colors">
          {t('Giữ số thẻ ngay', 'Reserve my number')} <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
};
