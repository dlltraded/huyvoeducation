import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Calendar, Check, CheckCircle2, ChevronDown, Crown, Gift, Hash,
  Loader2, Lock, MapPin, QrCode, ShieldCheck, Smartphone, Sparkles, Trophy, Users, Waves,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getStoredAttribution } from '../../lib/referralTracking';
import { useSettings } from '../../contexts/SettingsContext';
import { formatPhone, telHref } from '../../lib/phone';
import { EVENT_ARTICLES } from '../../data/events';

// Sunrise VIP Card — event landing article (plan: "Sunrise VIP · Kế hoạch triển khai", 12/2026).
// Facts from the plan: 300 cards SR0001–SR0300, 365 days from activation, 1 pool entry per day,
// QR check-in, member app (expiry + history), lost card is locked at once, number reservation
// 21/12/2026–10/01/2027, launch 11/01/2027. Price set by the owner: 1.999.000đ, 999.000đ offer.

const ARTICLE = EVENT_ARTICLES.find(a => a.slug === 'sunrise-vip')!;
const LIST_PRICE = 1_999_000;
const OFFER_PRICE = 999_000;
const DAYS = 365;
const TOTAL_CARDS = 300;
const LAUNCH = new Date('2027-01-11T07:00:00+07:00');
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';
const perDay = Math.round(OFFER_PRICE / DAYS); // ≈ 2.737đ

const fadeUp: any = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
};

const useCountdown = (target: Date) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target.getTime() - now);
  return {
    done: ms === 0,
    d: Math.floor(ms / 86_400_000),
    h: Math.floor((ms / 3_600_000) % 24),
    m: Math.floor((ms / 60_000) % 60),
    s: Math.floor((ms / 1000) % 60),
  };
};

const cardCode = (n: number) => `SR${String(n).padStart(4, '0')}`;

/** Decorative QR-like grid (not a real code). */
const FauxQr = ({ seed = 7 }: { seed?: number }) => {
  const cells = useMemo(() => {
    let x = seed;
    return Array.from({ length: 81 }, (_, i) => {
      x = (x * 9301 + 49297) % 233280;
      const r = Math.floor(i / 9), c = i % 9;
      const finder = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      return finder ? !(r % 2 === 1 && c % 2 === 1 && (r === 1 || r === 7) && (c === 1 || c === 7)) : x / 233280 > 0.48;
    });
  }, [seed]);
  return (
    <div className="grid grid-cols-9 gap-[2px] p-1.5 bg-white rounded-md w-[66px] h-[66px]">
      {cells.map((on, i) => <span key={i} className={on ? 'bg-brand-navy rounded-[1px]' : ''} />)}
    </div>
  );
};

const VipCard = ({ number, t }: { number: number; t: any }) => (
  <div className="relative w-full max-w-[420px] aspect-[1.586/1] rounded-[22px] overflow-hidden shadow-2xl shadow-black/40 ring-1 ring-white/15">
    <div className="absolute inset-0 bg-[linear-gradient(135deg,#1E2F63_0%,#16213F_55%,#0F172E_100%)]" />
    <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-brand-blue/50 blur-3xl" />
    <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-brand-green/25 blur-3xl" />
    <div className="absolute inset-x-0 bottom-0 brand-rule" />
    <div className="relative h-full p-5 sm:p-6 flex flex-col text-white">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <img src="/brand/hve-symbol-reversed.svg" alt="" className="h-8 w-auto" />
          <div className="leading-tight">
            <p className="font-heading font-semibold text-[13px]">Huy Võ <span className="text-brand-blue-soft">Education</span></p>
            <p className="text-[10px] text-white/60">Campus Sunrise</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow/95 text-brand-navy px-2.5 py-1 text-[10px] font-heading font-bold tracking-wider">
          <Crown size={12} /> VIP
        </span>
      </div>
      <div className="mt-auto flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1">{t('Thành viên sáng lập', 'Founding member')}</p>
          <p className="font-heading font-semibold text-2xl sm:text-3xl tracking-[0.12em]">{cardCode(number)}</p>
          <p className="text-[11px] text-white/70 mt-1">SUNRISE VIP · {DAYS} {t('ngày', 'days')}</p>
        </div>
        <FauxQr seed={number + 3} />
      </div>
    </div>
  </div>
);

const Stat = ({ v, l }: { v: string; l: string }) => (
  <div className="text-center">
    <p className="font-heading font-semibold text-3xl md:text-4xl text-gray-900">{v}</p>
    <p className="text-sm text-gray-500 mt-1">{l}</p>
  </div>
);

export const SunriseVip: React.FC = () => {
  const { t } = useOutletContext<any>() || { t: (vi: string) => vi };
  const { settings } = useSettings();
  const cd = useCountdown(LAUNCH);

  const [form, setForm] = useState({ name: '', phone: '', email: '', number: '', qty: '1', note: '' });
  const [agree, setAgree] = useState(true);
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');

  const wanted = Number(form.number);
  const numberValid = !form.number || (Number.isInteger(wanted) && wanted >= 1 && wanted <= TOTAL_CARDS);
  const previewNumber = numberValid && form.number ? wanted : 1;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!numberValid) { setErr(t('Số thẻ mong muốn phải từ 1 đến 300.', 'Preferred number must be 1–300.')); return; }
    if (!/^[+\d][\d\s.()-]{7,}$/.test(form.phone.trim())) { setErr(t('Vui lòng nhập số điện thoại hợp lệ.', 'Please enter a valid phone number.')); return; }
    setState('sending');
    const { src, ref } = getStoredAttribution();
    const source = src || ref || 'tin-tuc/sunrise-vip';
    // Server route saves the lead and emails the team; if it is unreachable,
    // fall back to saving directly so no reservation is lost.
    let saved = false;
    try {
      const r = await fetch('/api/sunrise-vip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source, website: honeypot }),
      });
      const j = await r.json().catch(() => ({}));
      saved = r.ok && j.saved === true;
    } catch { /* fall back below */ }
    if (!saved) {
      const note = [
        `[Sunrise VIP] Đăng ký giữ số thẻ · Giá ưu đãi ${vnd(OFFER_PRICE)}/${DAYS} ngày`,
        `Số lượng thẻ: ${form.qty}`,
        form.number ? `Số thẻ mong muốn: ${cardCode(wanted)}` : 'Số thẻ mong muốn: theo thứ tự đăng ký',
        form.email.trim() && `Email: ${form.email.trim()}`,
        form.note.trim() && `Ghi chú: ${form.note.trim()}`,
      ].filter(Boolean).join('\n');
      const { error } = await supabase.from('leads').insert({
        parent_name: form.name.trim(),
        phone: form.phone.trim(),
        child_name: '',
        child_age: null,
        child_school: null,
        package_selected: 'SUNRISE_VIP',
        programs: ['Thẻ Sunrise VIP'],
        note,
        site: 'sunrise-vip',
        source,
        status: 'new',
      });
      if (error) {
        console.error(error);
        setState('error');
        setErr(t('Chưa gửi được. Vui lòng thử lại hoặc gọi hotline.', 'Could not send. Please try again or call our hotline.'));
        return;
      }
    }
    setState('done');
  };

  const scrollToForm = () => document.getElementById('dang-ky')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const benefits = [
    { Icon: Calendar, vi: `${DAYS} ngày hiệu lực`, en: `${DAYS} days`, dVi: 'Tính từ ngày kích hoạt thẻ, không phải từ ngày đăng ký.', dEn: 'Counted from activation, not from sign-up.' },
    { Icon: Waves, vi: '1 lượt bơi mỗi ngày', en: 'One swim every day', dVi: 'Mỗi ngày một lượt vào hồ bơi Sunrise, cả năm.', dEn: 'One entry to the Sunrise pool every day of the year.' },
    { Icon: QrCode, vi: 'Tự check-in bằng QR', en: 'QR self check-in', dVi: 'Quét mã tại cổng, vào bơi trong vài giây, không xếp hàng ghi sổ.', dEn: 'Scan at the gate and you are in, no paper logbook.' },
    { Icon: Smartphone, vi: 'App thành viên', en: 'Member app', dVi: 'Xem hạn thẻ và lịch sử bơi của bạn ngay trên điện thoại.', dEn: 'See your expiry date and swim history on your phone.' },
    { Icon: Lock, vi: 'Mất thẻ, khóa ngay', en: 'Lost card? Locked at once', dVi: 'Báo lễ tân là thẻ bị khóa, quyền lợi của bạn được giữ nguyên.', dEn: 'Tell reception and the card is locked; your membership is protected.' },
    { Icon: Hash, vi: 'Mã thẻ riêng', en: 'Your own number', dVi: 'Mỗi thành viên một mã SR0001–SR0300, một hồ sơ, một mã QR.', dEn: 'One number SR0001–SR0300, one profile, one QR per member.' },
  ];

  const founderPerks = [
    { Icon: Crown, vi: 'Danh hiệu "Thành viên sáng lập"', en: '"Founding member" title', dVi: 'Chỉ dành cho 300 thẻ đợt đầu, in ngay trên thẻ.', dEn: 'Only for the first 300 cards, printed on the card.' },
    { Icon: Trophy, vi: 'Bảng vàng chuyên cần', en: 'Monthly attendance board', dVi: 'Vinh danh thành viên chăm chỉ nhất mỗi tháng, từ dữ liệu check-in thật.', dEn: 'Recognising the most regular swimmers each month, from real check-in data.' },
    { Icon: Users, vi: 'Ngày hội thành viên', en: 'Member days', dVi: 'Gặp gỡ, giao lưu định kỳ trong cộng đồng 300 người cùng sống khỏe.', dEn: 'Regular get-togethers for a community of 300 people who swim.' },
  ];

  const faqs = [
    { qVi: 'Đăng ký bây giờ đã phải trả tiền chưa?', qEn: 'Do I pay now?', aVi: `Chưa. Bạn chỉ giữ chỗ và số thẻ. Thanh toán ${vnd(OFFER_PRICE)} khi nhận và kích hoạt thẻ tại quầy lễ tân Sunrise, từ ngày ra mắt 11/01/2027.`, aEn: `No. You only reserve a place and a number. You pay ${vnd(OFFER_PRICE)} when you collect and activate the card at Sunrise reception, from launch day 11/01/2027.` },
    { qVi: '365 ngày được tính từ khi nào?', qEn: 'When do the 365 days start?', aVi: 'Từ ngày thẻ được kích hoạt, không phải từ ngày đăng ký giữ số.', aEn: 'From the day the card is activated, not from the reservation date.' },
    { qVi: 'Tôi chọn được số thẻ đẹp không?', qEn: 'Can I choose my number?', aVi: 'Được. Ghi số bạn thích (1–300) trong form. Số được xếp theo thứ tự đăng ký; nếu số đã có người giữ, HVE gọi lại để bạn chọn số khác.', aEn: 'Yes. Enter the number you like (1–300). Numbers go in order of registration; if yours is taken, HVE calls you to pick another.' },
    { qVi: 'Một thẻ dùng chung cho nhiều người được không?', qEn: 'Can several people share one card?', aVi: 'Không. Mỗi thẻ gắn với một hồ sơ thành viên và hệ thống chỉ ghi nhận 1 lượt vào mỗi ngày. Gia đình nhiều người có thể đăng ký nhiều thẻ trong cùng một form.', aEn: 'No. Each card is tied to one member profile and the system allows one entry per day. Families can reserve several cards in one form.' },
    { qVi: 'Mất thẻ thì sao?', qEn: 'What if I lose my card?', aVi: 'Báo ngay cho lễ tân để khóa thẻ. Quyền lợi còn lại của bạn được bảo vệ, không ai dùng được thẻ đã khóa.', aEn: 'Tell reception and the card is locked straight away. Your remaining membership is protected.' },
    { qVi: 'Hồ bơi có an toàn cho trẻ em không?', qEn: 'Is the pool safe for children?', aVi: 'Theo Chính sách bảo vệ trẻ em HVE-POL-01, khu vực hồ bơi luôn có nhân viên cứu hộ trực và người có chứng nhận sơ cấp cứu.', aEn: 'Under Child Protection Policy HVE-POL-01, a lifeguard and a first-aid-certified staff member are always on duty at the pool.' },
  ];

  return (
    <div className="bg-white">
      <Helmet>
        <title>{`${t(ARTICLE.title.vi, ARTICLE.title.en)} | Huy Võ Education`}</title>
        <meta name="description" content={t(ARTICLE.summary.vi, ARTICLE.summary.en)} />
        <meta property="og:title" content={t(ARTICLE.title.vi, ARTICLE.title.en)} />
        <meta property="og:image" content={`https://www.huyvoeducation.vn${ARTICLE.cover}`} />
      </Helmet>

      {/* HERO */}
      <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 bg-brand-navy overflow-hidden text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(55,87,182,0.55),transparent_55%),radial-gradient(circle_at_5%_95%,rgba(80,172,73,0.22),transparent_45%)]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative max-w-6xl mx-auto px-6">
          <Link to="/tin-tuc" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white mb-8">
            <ArrowLeft size={16} /> {t('Hoạt động', 'News & activities')}
          </Link>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div initial="hidden" animate="visible" variants={fadeUp}>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-4 py-1.5 text-xs font-bold tracking-widest uppercase text-brand-blue-soft mb-6">
                <Sparkles size={14} /> {t('Ra mắt 11/01/2027 · Campus Sunrise', 'Launching 11/01/2027 · Sunrise campus')}
              </p>
              <h1 className="font-heading font-semibold text-4xl md:text-5xl lg:text-6xl leading-[1.08] mb-5 text-white">
                {t('300 thành viên sáng lập', '300 founding members')}<br />
                <span className="text-brand-blue-soft">Sunrise VIP</span>
              </h1>
              <p className="text-xl text-white/85 mb-8">
                {t('Bơi mỗi sáng. Khỏe mỗi ngày. Đặc quyền VIP Sunrise.', 'Swim every morning. Healthy every day. Sunrise VIP privileges.')}
              </p>

              <div className="rounded-3xl bg-white/[0.07] border border-white/15 p-6 mb-8 max-w-md">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-white/60 line-through text-lg">{vnd(LIST_PRICE)}</span>
                  <span className="rounded-full bg-brand-green text-white text-xs font-heading font-bold px-3 py-1">
                    {t('Giảm ngay 1.000.000đ', 'Save 1,000,000đ')}
                  </span>
                </div>
                <p className="font-heading font-semibold text-5xl tracking-tight">{vnd(OFFER_PRICE)}</p>
                <p className="text-white/75 mt-2">
                  {t(`cho ${DAYS} ngày · chỉ khoảng ${vnd(perDay)} mỗi ngày`, `for ${DAYS} days · about ${vnd(perDay)} a day`)}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button onClick={scrollToForm} className="inline-flex items-center gap-2 bg-white text-brand-navy hover:bg-brand-blue-tint font-heading font-bold px-7 py-4 rounded-full transition-colors">
                  {t('Giữ số thẻ ngay', 'Reserve my number')} <ArrowRight size={18} />
                </button>
                <a href="#quyen-loi" className="inline-flex items-center gap-2 border border-white/30 hover:bg-white/10 font-heading font-semibold px-7 py-4 rounded-full transition-colors">
                  {t('Xem quyền lợi', 'See benefits')}
                </a>
              </div>
              <p className="text-sm text-white/60 mt-4">{t('Chưa cần thanh toán khi đăng ký giữ số.', 'No payment needed to reserve.')}</p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }} className="flex flex-col items-center gap-10">
              <div className="w-full max-w-[420px] -rotate-[4deg]"><VipCard number={previewNumber} t={t} /></div>
              {!cd.done && (
                <div className="w-full max-w-[420px]">
                  <p className="text-center text-xs uppercase tracking-widest text-white/60 mb-3">{t('Đếm ngược ngày ra mắt', 'Countdown to launch')}</p>
                  <div className="grid grid-cols-4 gap-3">
                    {[[cd.d, t('ngày', 'days')], [cd.h, t('giờ', 'hrs')], [cd.m, t('phút', 'min')], [cd.s, t('giây', 'sec')]].map(([v, l]) => (
                      <div key={String(l)} className="rounded-2xl bg-white/[0.07] border border-white/15 py-3 text-center">
                        <p className="font-heading font-semibold text-2xl tabular-nums">{String(v).padStart(2, '0')}</p>
                        <p className="text-[11px] text-white/60">{l}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-12 border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          <Stat v="300" l={t('thẻ đợt đầu', 'first-edition cards')} />
          <Stat v="365" l={t('ngày hiệu lực', 'days valid')} />
          <Stat v="1" l={t('lượt bơi mỗi ngày', 'swim per day')} />
          <Stat v="QR" l={t('check-in tự động', 'self check-in')} />
        </div>
      </section>

      {/* WHY NOW */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="uppercase tracking-widest text-xs font-bold text-brand-blue mb-3">{t('Vì sao nên giữ số ngay', 'Why reserve now')}</p>
          <h2 className="text-3xl md:text-4xl font-heading font-semibold text-gray-900 mb-10 max-w-3xl">
            {t('Chỉ 300 thẻ. Chỉ một lần được là người đầu tiên.', 'Only 300 cards. You only get to be first once.')}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { Icon: Gift, vi: 'Giá sáng lập, giảm một nửa', en: 'Founding price, half off', dVi: `${vnd(OFFER_PRICE)} thay vì ${vnd(LIST_PRICE)}, dành riêng cho 300 thẻ đợt đầu SR0001–SR0300.`, dEn: `${vnd(OFFER_PRICE)} instead of ${vnd(LIST_PRICE)}, only for the first 300 cards SR0001–SR0300.` },
              { Icon: Hash, vi: 'Chọn số thẻ bạn thích', en: 'Pick your number', dVi: 'Ngày sinh, số may mắn hay SR0001: số đẹp được xếp theo thứ tự đăng ký, ai giữ trước được trước.', dEn: 'A birthday, a lucky number or SR0001: numbers go in order of registration.' },
              { Icon: Crown, vi: 'Mãi là thành viên sáng lập', en: 'Founding member, for good', dVi: 'Danh hiệu chỉ có ở đợt đầu, cùng bảng vàng chuyên cần và ngày hội thành viên.', dEn: 'A title only the first edition carries, plus the attendance board and member days.' },
            ].map(r => (
              <motion.div key={r.vi} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="rounded-3xl border border-gray-100 p-7 bg-white shadow-sm">
                <span className="w-12 h-12 rounded-2xl bg-brand-blue-tint text-brand-blue flex items-center justify-center mb-5"><r.Icon size={22} /></span>
                <h3 className="font-heading font-semibold text-lg text-gray-900 mb-2">{t(r.vi, r.en)}</h3>
                <p className="text-gray-600 leading-relaxed">{t(r.dVi, r.dEn)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section id="quyen-loi" className="py-20 bg-gray-50 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-6">
          <p className="uppercase tracking-widest text-xs font-bold text-brand-blue mb-3">{t('Quyền lợi thành viên', 'Member benefits')}</p>
          <h2 className="text-3xl md:text-4xl font-heading font-semibold text-gray-900 mb-10">{t('Một tấm thẻ, cả năm bơi khỏe', 'One card, a year of swimming')}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
            {benefits.map(b => (
              <div key={b.vi} className="rounded-2xl bg-white border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-2">
                  <b.Icon size={20} className="text-brand-blue shrink-0" />
                  <h3 className="font-heading font-semibold text-gray-900">{t(b.vi, b.en)}</h3>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{t(b.dVi, b.dEn)}</p>
              </div>
            ))}
          </div>
          <div className="rounded-3xl bg-brand-navy text-white p-8 md:p-10 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 brand-rule" />
            <h3 className="font-heading font-semibold text-2xl mb-6 text-white">{t('Đặc quyền riêng của 300 thành viên sáng lập', 'Extra for the 300 founding members')}</h3>
            <div className="grid md:grid-cols-3 gap-6">
              {founderPerks.map(p => (
                <div key={p.vi}>
                  <p.Icon size={22} className="text-brand-yellow mb-3" />
                  <p className="font-heading font-semibold mb-1">{t(p.vi, p.en)}</p>
                  <p className="text-sm text-white/70 leading-relaxed">{t(p.dVi, p.dEn)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS + VALUE */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-12">
          <div>
            <p className="uppercase tracking-widest text-xs font-bold text-brand-blue mb-3">{t('Mỗi ngày với thẻ VIP', 'A day with your VIP card')}</p>
            <h2 className="text-3xl font-heading font-semibold text-gray-900 mb-8">{t('Đến, quét, bơi.', 'Arrive, scan, swim.')}</h2>
            <ol className="space-y-5">
              {[
                [t('Đến cổng hồ bơi Sunrise', 'Arrive at the Sunrise pool gate'), t('Mang thẻ hoặc mở app thành viên trên điện thoại.', 'Bring your card or open the member app.')],
                [t('Quét QR, vào bơi', 'Scan the QR, go swim'), t('Hệ thống ghi nhận lượt vào trong vài giây, không cần ghi sổ.', 'Your entry is recorded in seconds, no logbook.')],
                [t('Theo dõi trên app', 'Track it in the app'), t('Xem thẻ còn bao nhiêu ngày và lịch sử bơi của bạn.', 'See how many days are left and your swim history.')],
              ].map(([h, d], i) => (
                <li key={h} className="flex gap-4">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-brand-blue text-white font-heading font-semibold flex items-center justify-center">{i + 1}</span>
                  <div><p className="font-heading font-semibold text-gray-900">{h}</p><p className="text-gray-600">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-3xl border border-gray-100 p-8 bg-brand-blue-tint/50">
            <p className="uppercase tracking-widest text-xs font-bold text-brand-blue mb-3">{t('Tính thử', 'Do the maths')}</p>
            <h3 className="text-2xl font-heading font-semibold text-gray-900 mb-6">{t('Rẻ hơn một ly trà đá mỗi ngày', 'Less than a glass of iced tea a day')}</h3>
            <dl className="divide-y divide-gray-200/70 text-gray-700">
              {[
                [t('Giá niêm yết', 'List price'), <span className="line-through text-gray-400">{vnd(LIST_PRICE)}</span>],
                [t('Giá thành viên sáng lập', 'Founding price'), <span className="font-heading font-semibold text-brand-blue text-xl">{vnd(OFFER_PRICE)}</span>],
                [t('Bạn tiết kiệm', 'You save'), <span className="font-semibold text-brand-green">{vnd(LIST_PRICE - OFFER_PRICE)}</span>],
                [t('Mỗi tháng', 'Per month'), <span>≈ {vnd(Math.round(OFFER_PRICE / 12))}</span>],
                [t('Mỗi ngày', 'Per day'), <span>≈ {vnd(perDay)}</span>],
              ].map(([k, v], i) => (
                <div key={i} className="flex items-center justify-between py-3.5"><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* TIMELINE */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6">
          <p className="uppercase tracking-widest text-xs font-bold text-brand-blue mb-3">{t('Lộ trình', 'Timeline')}</p>
          <h2 className="text-3xl md:text-4xl font-heading font-semibold text-gray-900 mb-10">{t('Ba mốc để nhớ', 'Three dates to remember')}</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              ['21/12/2026 – 10/01/2027', t('Giữ số thẻ', 'Reserve your number'), t('Đăng ký online hoặc tại quầy để giữ chỗ và số thẻ yêu thích.', 'Sign up online or at the desk to hold your place and number.')],
              ['11/01/2027', t('Ngày ra mắt', 'Launch day'), t('Lễ trao thẻ cho thành viên đầu tiên, hướng dẫn check-in QR tại chỗ, góc chụp ảnh check-in.', 'First cards handed over, on-site QR check-in help and a photo corner.')],
              ['11/01 – 10/02/2027', t('30 ngày lan tỏa', '30 days of momentum'), t('Câu chuyện thành viên mỗi tuần và bảng vàng chuyên cần đầu tiên.', 'Weekly member stories and the first attendance board.')],
            ].map(([d, h, p], i) => (
              <div key={d} className={`rounded-3xl p-7 border ${i === 1 ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white border-gray-100'}`}>
                <p className={`text-sm font-semibold mb-2 ${i === 1 ? 'text-brand-blue-soft' : 'text-brand-blue'}`}>{d}</p>
                <h3 className={`font-heading font-semibold text-xl mb-2 ${i === 1 ? 'text-white' : 'text-gray-900'}`}>{h}</h3>
                <p className={i === 1 ? 'text-white/75' : 'text-gray-600'}>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FORM */}
      <section id="dang-ky" className="py-20 scroll-mt-20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="rounded-[2rem] shadow-2xl overflow-hidden grid md:grid-cols-5">
            <div className="md:col-span-2 bg-brand-navy text-white p-8 md:p-10 flex flex-col gap-8">
              <div>
                <h2 className="text-3xl font-heading font-semibold text-white mb-3">{t('Giữ số thẻ của bạn', 'Reserve your number')}</h2>
                <p className="text-white/75">{t('Điền 1 phút. HVE gọi xác nhận số thẻ và hẹn ngày nhận thẻ.', 'One minute. HVE calls to confirm your number and pick-up date.')}</p>
              </div>
              <div className="flex justify-center"><div className="w-full max-w-[300px]"><VipCard number={previewNumber} t={t} /></div></div>
              <ul className="space-y-2.5 text-sm text-white/80">
                {[t('Chưa cần thanh toán', 'No payment now'), t(`Thanh toán ${vnd(OFFER_PRICE)} khi nhận thẻ`, `Pay ${vnd(OFFER_PRICE)} when you collect`), t('Hiệu lực tính từ ngày kích hoạt', 'Valid from activation')].map(x => (
                  <li key={x} className="flex gap-2"><Check size={18} className="text-brand-green shrink-0" />{x}</li>
                ))}
              </ul>
              <div className="mt-auto text-sm space-y-1.5">
                <p className="text-white/60">{t('Cần hỗ trợ ngay?', 'Need help now?')}</p>
                <a href={telHref(settings.phone)} className="block font-heading font-semibold text-lg hover:text-brand-blue-soft">{formatPhone(settings.phone)}</a>
              </div>
            </div>

            <div className="md:col-span-3 bg-white p-8 md:p-10">
              {state === 'done' ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-10">
                  <div className="w-20 h-20 rounded-full bg-[#EDF7EC] text-brand-green flex items-center justify-center mb-6"><CheckCircle2 size={40} /></div>
                  <h3 className="text-2xl font-heading font-semibold text-gray-900 mb-2">{t('Đã giữ chỗ cho bạn!', 'Your place is held!')}</h3>
                  <p className="text-gray-600 max-w-sm">
                    {t(
                      `Cảm ơn ${form.name.trim() || 'bạn'}. HVE sẽ gọi để xác nhận số thẻ${form.number ? ` ${cardCode(wanted)}` : ''} và hẹn ngày nhận thẻ. Hẹn gặp bạn ở hồ bơi Sunrise!`,
                      `Thank you ${form.name.trim() || ''}. HVE will call to confirm your number${form.number ? ` ${cardCode(wanted)}` : ''} and pick-up date. See you at the Sunrise pool!`
                    )}
                  </p>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-5">
                  {/* Hidden from people; bots that fill every field are ignored server-side. */}
                  <input type="text" name="website" value={honeypot} onChange={e => setHoneypot(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
                  <div className="grid sm:grid-cols-2 gap-5">
                    <label className="block">
                      <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Họ và tên *', 'Full name *')}</span>
                      <input required value={form.name} onChange={set('name')} className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 outline-none" />
                    </label>
                    <label className="block">
                      <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Số điện thoại *', 'Phone *')}</span>
                      <input required type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 outline-none" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="block text-sm font-semibold text-gray-700 mb-2">Email</span>
                    <input type="email" value={form.email} onChange={set('email')} placeholder={t('Để nhận xác nhận (không bắt buộc)', 'For confirmation (optional)')} className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 outline-none" />
                  </label>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <label className="block">
                      <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Số thẻ mong muốn', 'Preferred number')}</span>
                      <div className="flex items-stretch rounded-xl border border-gray-200 bg-gray-50 focus-within:bg-white focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/20 overflow-hidden">
                        <span className="px-3 flex items-center text-gray-500 font-semibold bg-gray-100 border-r border-gray-200">SR</span>
                        <input type="number" min={1} max={TOTAL_CARDS} value={form.number} onChange={set('number')} placeholder="1–300" className="w-full px-3 py-3 bg-transparent outline-none" />
                      </div>
                      <span className={`block text-xs mt-1.5 ${numberValid ? 'text-gray-500' : 'text-red-500'}`}>
                        {numberValid
                          ? (form.number ? t(`Bạn chọn ${cardCode(wanted)}`, `You picked ${cardCode(wanted)}`) : t('Để trống: xếp số theo thứ tự đăng ký', 'Leave blank: next number in line'))
                          : t('Chọn từ 1 đến 300', 'Choose 1 to 300')}
                      </span>
                    </label>
                    <label className="block">
                      <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Số lượng thẻ', 'Number of cards')}</span>
                      <select value={form.qty} onChange={set('qty')} className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-brand-blue outline-none">
                        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} {t('thẻ', n > 1 ? 'cards' : 'card')}</option>)}
                      </select>
                      <span className="block text-xs mt-1.5 text-gray-500">{t('Cho cả gia đình, mỗi người một thẻ', 'For the family, one card each')}</span>
                    </label>
                  </div>
                  <label className="block">
                    <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Ghi chú', 'Notes')}</span>
                    <textarea rows={2} value={form.note} onChange={set('note')} placeholder={t('VD: muốn nhận thẻ đúng ngày ra mắt 11/01', 'e.g. I would like my card on launch day')} className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 outline-none" />
                  </label>
                  <label className="flex items-start gap-3 text-sm text-gray-600">
                    <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} className="w-5 h-5 mt-0.5 accent-brand-blue" />
                    <span>{t('Tôi đồng ý để HVE liên hệ xác nhận đăng ký thẻ Sunrise VIP.', 'I agree that HVE may contact me about my Sunrise VIP reservation.')}</span>
                  </label>
                  {err && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{err}</p>}
                  <button type="submit" disabled={state === 'sending' || !agree} className="w-full flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-dark disabled:opacity-60 text-white font-heading font-bold text-lg py-4 rounded-xl shadow-lg shadow-brand-blue/20 transition-colors">
                    {state === 'sending' ? <><Loader2 size={20} className="animate-spin" /> {t('Đang gửi...', 'Sending...')}</> : <>{t(`Giữ số thẻ · ${vnd(OFFER_PRICE)}`, `Reserve · ${vnd(OFFER_PRICE)}`)}</>}
                  </button>
                  <p className="text-xs text-gray-500 flex items-center gap-1.5"><ShieldCheck size={14} /> {t('Thông tin chỉ dùng để xác nhận đăng ký thẻ.', 'Your details are only used for your card reservation.')}</p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-3xl font-heading font-semibold text-gray-900 mb-8 text-center">{t('Câu hỏi thường gặp', 'Questions')}</h2>
          <div className="space-y-3">
            {faqs.map(f => (
              <details key={f.qVi} className="group rounded-2xl bg-white border border-gray-100 px-6 py-5">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-heading font-semibold text-gray-900">
                  {t(f.qVi, f.qEn)}
                  <ChevronDown size={20} className="text-brand-blue shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="text-gray-600 leading-relaxed mt-3">{t(f.aVi, f.aEn)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA + TERMS */}
      <section className="py-20 bg-brand-navy text-white relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 brand-rule" />
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-semibold text-white mb-4">{t('Bạn sẽ là số mấy trong 300?', 'Which of the 300 will you be?')}</h2>
          <p className="text-white/75 mb-8">{t(`${vnd(OFFER_PRICE)} cho ${DAYS} ngày bơi. Giá sáng lập chỉ dành cho đợt đầu.`, `${vnd(OFFER_PRICE)} for ${DAYS} days of swimming. Founding price for the first edition only.`)}</p>
          <button onClick={scrollToForm} className="inline-flex items-center gap-2 bg-white text-brand-navy hover:bg-brand-blue-tint font-heading font-bold px-8 py-4 rounded-full transition-colors">
            {t('Giữ số thẻ ngay', 'Reserve my number')} <ArrowRight size={18} />
          </button>
          <div className="mt-12 pt-8 border-t border-white/10 text-left text-sm text-white/60 leading-relaxed space-y-2">
            <p className="flex items-start gap-2"><MapPin size={16} className="shrink-0 mt-0.5" /> {t('Hồ bơi Campus Sunrise, xã Bình Minh, TP. Đồng Nai.', 'Sunrise campus pool, Bình Minh, Đồng Nai.')}</p>
            <p>
              {t(
                `Điều kiện: giá ưu đãi ${vnd(OFFER_PRICE)} (giá niêm yết ${vnd(LIST_PRICE)}) áp dụng cho 300 thẻ đợt đầu mang mã SR0001–SR0300. Thẻ có hiệu lực ${DAYS} ngày kể từ ngày kích hoạt, mỗi ngày 1 lượt vào hồ bơi, mỗi thẻ gắn với một hồ sơ thành viên. Đăng ký online là giữ chỗ, chưa phải thanh toán; thẻ được bán và kích hoạt tại quầy lễ tân từ ngày 11/01/2027. Số thẻ mong muốn được xếp theo thứ tự đăng ký.`,
                `Terms: the ${vnd(OFFER_PRICE)} offer (list price ${vnd(LIST_PRICE)}) applies to the first 300 cards, SR0001–SR0300. Cards are valid for ${DAYS} days from activation, one pool entry per day, one member profile per card. Online sign-up reserves a place only; cards are sold and activated at reception from 11/01/2027. Preferred numbers are allocated in order of registration.`
              )}
            </p>
            <p>{t('Chi tiết khác: ', 'Other details: ')}<a href="mailto:quoctrang@huyvoeducation.vn" className="underline decoration-white/30 hover:text-white">quoctrang@huyvoeducation.vn</a></p>
          </div>
        </div>
      </section>
    </div>
  );
};
