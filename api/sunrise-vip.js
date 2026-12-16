// POST /api/sunrise-vip — Sunrise VIP card reservation.
// 1) saves the lead in Supabase (same table and shape as before), then
// 2) emails the team via Resend, the same way the HĐTV site does
//    (env: RESEND_API_KEY, NOTIFY_EMAILS, MAIL_FROM, MAIL_REPLY_TO), and
// 3) if the visitor left an email, sends them a short confirmation.
// The lead is saved even when email sending fails, so no reservation is lost.

const OFFER = '999.000đ';
const DAYS = 365;

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (s, max = 300) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const cardCode = (n) => `SR${String(n).padStart(4, '0')}`;

// Mail goes through the hve-hdtv relay (it holds the Resend key and the
// verified sender domain). A local RESEND_API_KEY, if ever set, is used directly.
const sendMail = async ({ to, subject, html, text, replyTo }) => {
  const from = process.env.MAIL_FROM || 'Huy Võ Education <no-reply@notify.huyvoeducation.vn>';
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    return { ok: r.ok, reason: r.ok ? '' : `resend ${r.status} ${(await r.text()).slice(0, 200)}` };
  }
  const relay = process.env.NOTIFY_RELAY_URL;
  const secret = process.env.NOTIFY_RELAY_SECRET;
  if (!relay || !secret) return { ok: false, reason: 'no mail transport configured' };
  // The relay accepts "team" (its NOTIFY_EMAILS) or a single visitor address.
  const r = await fetch(relay, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-relay-secret': secret },
    body: JSON.stringify({ from, to, subject, html, text, replyTo }),
  });
  return { ok: r.ok, reason: r.ok ? '' : `relay ${r.status} ${(await r.text()).slice(0, 200)}` };
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  // Honeypot: real visitors never fill this hidden field.
  if (b.website) return res.status(200).json({ ok: true, saved: true });

  const name = clean(b.name, 120);
  const phone = clean(b.phone, 30);
  const email = clean(b.email, 160);
  const note = clean(b.note, 600);
  const qty = Math.min(5, Math.max(1, parseInt(b.qty, 10) || 1));
  const num = b.number === '' || b.number == null ? null : parseInt(b.number, 10);
  const source = clean(b.source, 120) || 'tin-tuc/sunrise-vip';

  if (!name || !/^[+\d][\d\s.()-]{7,}$/.test(phone)) return res.status(400).json({ ok: false, error: 'invalid' });
  if (num !== null && !(num >= 1 && num <= 300)) return res.status(400).json({ ok: false, error: 'number' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'email' });

  const wanted = num ? cardCode(num) : 'theo thứ tự đăng ký';
  const leadNote = [
    `[Sunrise VIP] Đăng ký giữ số thẻ · Giá ưu đãi ${OFFER}/${DAYS} ngày`,
    `Số lượng thẻ: ${qty}`,
    `Số thẻ mong muốn: ${wanted}`,
    email && `Email: ${email}`,
    note && `Ghi chú: ${note}`,
  ].filter(Boolean).join('\n');

  // 1) Save the lead (anon key, same insert the browser used to make).
  const url = process.env.VITE_SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY;
  const ins = await fetch(`${url}/rest/v1/leads`, {
    method: 'POST',
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      parent_name: name, phone, child_name: '', child_age: null, child_school: null,
      package_selected: 'SUNRISE_VIP', programs: ['Thẻ Sunrise VIP'], note: leadNote,
      site: 'sunrise-vip', source, status: 'new',
    }),
  }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
  if (!ins.ok) {
    console.error('sunrise-vip insert failed', ins.status, await ins.text());
    return res.status(502).json({ ok: false, saved: false });
  }

  // 2) Notify the team (same recipients as HĐTV).
  const when = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const recipients = String(process.env.NOTIFY_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const rows = [
    ['Họ tên', name], ['Điện thoại', phone], ['Email', email || '—'],
    ['Số thẻ mong muốn', wanted], ['Số lượng thẻ', String(qty)], ['Ghi chú', note || '—'],
    ['Thời gian', when], ['Nguồn', source],
  ];
  let team = { ok: false, reason: 'no recipients' };
  if (recipients.length || process.env.NOTIFY_RELAY_URL) {
    team = await sendMail({
      to: process.env.RESEND_API_KEY ? recipients : 'team',
      replyTo: email || undefined,
      subject: `Sunrise VIP – giữ số thẻ: ${name} (${phone})${num ? ` – ${cardCode(num)}` : ''}${qty > 1 ? ` x${qty}` : ''}`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\nXem trong admin: https://www.huyvoeducation.vn/admin/leads',
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1B1B1D">
        <h2 style="color:#3757B6;margin:0 0 12px">Đăng ký giữ số thẻ Sunrise VIP</h2>
        <table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#555">${esc(k)}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>`).join('')}</table>
        <p style="margin-top:16px">Giá ưu đãi ${OFFER} cho ${DAYS} ngày. Gọi lại xác nhận số thẻ và hẹn ngày nhận thẻ.</p>
        <p><a href="https://www.huyvoeducation.vn/admin/leads" style="color:#3757B6">Mở danh sách trong admin</a></p></div>`,
    }).catch((e) => ({ ok: false, reason: String(e) }));
    if (!team.ok) console.error('sunrise-vip team mail failed', team.reason);
  }

  // 3) Confirmation to the visitor (optional).
  if (email) {
    const r = await sendMail({
      to: process.env.RESEND_API_KEY ? [email] : email,
      replyTo: process.env.MAIL_REPLY_TO || undefined,
      subject: `Huy Võ Education đã nhận đăng ký thẻ Sunrise VIP của ${name}`,
      text: `Chào ${name},\n\nHuy Võ Education đã nhận đăng ký giữ số thẻ Sunrise VIP của bạn.\nSố thẻ mong muốn: ${wanted} · Số lượng: ${qty}\nGiá thành viên sáng lập: ${OFFER} cho ${DAYS} ngày, mỗi ngày 1 lượt bơi.\n\nChúng tôi sẽ gọi số ${phone} để xác nhận số thẻ và hẹn ngày nhận thẻ. Thẻ được bán và kích hoạt tại quầy lễ tân Sunrise từ ngày ra mắt 11/01/2027; hiệu lực ${DAYS} ngày tính từ ngày kích hoạt.\n\nBơi mỗi sáng. Khỏe mỗi ngày. Đặc quyền VIP Sunrise.\nHuy Võ Education`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1B1B1D;max-width:560px">
        <div style="background:#16213F;color:#fff;padding:24px;border-radius:14px">
          <p style="margin:0;color:#A9BCF2;font-size:12px;letter-spacing:.15em">THÀNH VIÊN SÁNG LẬP · SUNRISE VIP</p>
          <p style="margin:8px 0 0;font-size:26px;letter-spacing:.1em"><b>${esc(num ? cardCode(num) : 'SR····')}</b></p>
        </div>
        <p>Chào ${esc(name)},</p>
        <p>Huy Võ Education đã nhận đăng ký giữ số thẻ <b>Sunrise VIP</b> của bạn.</p>
        <ul><li>Số thẻ mong muốn: <b>${esc(wanted)}</b></li><li>Số lượng: <b>${qty}</b></li>
        <li>Giá thành viên sáng lập: <b>${OFFER}</b> cho ${DAYS} ngày, mỗi ngày 1 lượt bơi</li></ul>
        <p>Chúng tôi sẽ gọi số <b>${esc(phone)}</b> để xác nhận số thẻ và hẹn ngày nhận thẻ. Thẻ được bán và kích hoạt tại quầy lễ tân Sunrise từ ngày ra mắt <b>11/01/2027</b>; hiệu lực ${DAYS} ngày tính từ ngày kích hoạt.</p>
        <p style="color:#3757B6"><b>Bơi mỗi sáng. Khỏe mỗi ngày. Đặc quyền VIP Sunrise.</b></p>
        <p style="color:#777;font-size:12px">Huy Võ Education · www.huyvoeducation.vn</p></div>`,
    }).catch((e) => ({ ok: false, reason: String(e) }));
    if (!r.ok) console.error('sunrise-vip confirmation failed', r.reason);
  }

  return res.status(200).json({ ok: true, saved: true, notified: team.ok });
}
