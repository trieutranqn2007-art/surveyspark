import 'server-only';
import nodemailer from 'nodemailer';
import { headers } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';

/**
 * Gửi email qua Gmail SMTP.
 * Cần 2 biến môi trường trên Vercel:
 *   GMAIL_USER         = địa chỉ Gmail dùng để gửi
 *   GMAIL_APP_PASSWORD = mật khẩu ứng dụng 16 ký tự (Google Account → Bảo mật → Mật khẩu ứng dụng)
 */
export const mailEnabled = () => !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  if (process.env.MAIL_TEST_JSON) return nodemailer.createTransport({ jsonTransport: true });
  if (!transporter)
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, '') },
    });
  return transporter;
}

const secret = new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-secret-surveyspark-change-me-0123456789');

export async function verifyToken(uid: string) {
  return new SignJWT({ uid, p: 'verify' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(secret);
}
export async function readVerifyToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.p === 'verify' && typeof payload.uid === 'string' ? payload.uid : null;
  } catch {
    return null;
  }
}

export async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function layout(title: string, body: string, base: string, footer?: string) {
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#FFFAF6;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2B2758">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFAF6;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="padding:0 8px 18px 8px;font-size:22px;font-weight:800;letter-spacing:-.3px">
    <span style="color:#8F7CFF;font-size:24px">✦</span> Survey<span style="color:#FFBE9E">Spark</span>
  </td></tr>
  <tr><td style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 10px 40px -12px rgba(99,71,245,.25)">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="background-color:#8F7CFF;height:8px;line-height:8px;font-size:0">&nbsp;</td></tr>
      <tr><td style="padding:32px 32px 28px 32px">${body}</td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:#7C789F;text-align:center">
    ${footer ?? `Bạn nhận email này vì vừa đăng ký tài khoản tại <a href="${base}" style="color:#7A66F0">SurveySpark</a>.<br>
    Nếu không phải bạn, hãy bỏ qua email này. Tài khoản chưa xác nhận sẽ không nhận được điểm.`}
  </td></tr>
</table></td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px 0"><tr><td style="border-radius:999px;background:#7A66F0;">
  <a href="${href}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${label}</a></td></tr></table>`;
}

export async function sendWelcomeEmail(to: string, name: string, uid: string, welcomePoints: number) {
  if (!mailEnabled() && !process.env.MAIL_TEST_JSON) return { sent: false, reason: 'not-configured' as const };
  const base = await baseUrl();
  const link = `${base}/xac-nhan?token=${encodeURIComponent(await verifyToken(uid))}`;
  const first = esc(name.split(' ').filter(Boolean).slice(-1)[0] ?? name);
  const steps = [
    ['1', 'Điền khảo sát của bạn bè', 'Mỗi phút bạn bỏ ra = 1 điểm, cộng vào ví khi chủ form duyệt.'],
    ['2', 'Đăng khảo sát của bạn', 'Dùng điểm để có người điền form, đúng đối tượng bạn cần.'],
    ['3', 'Giữ uy tín thật cao', 'Điền trung thực, điền bừa sẽ bị hệ thống phát hiện và cảnh cáo.'],
  ]
    .map(([n, t, d]) => `<tr><td width="40" valign="top" style="padding:8px 0"><div style="width:30px;height:30px;line-height:30px;border-radius:10px;background:#FFFAF6;color:#7A66F0;font-weight:800;text-align:center;font-size:14px">${n}</div></td>
      <td style="padding:8px 0"><div style="font-weight:700;font-size:15px">${t}</div><div style="font-size:14px;color:#4A4672;line-height:1.5">${d}</div></td></tr>`)
    .join('');
  const body = `
    <h1 style="margin:0 0 10px 0;font-size:26px;line-height:1.25;font-weight:800">Chào mừng ${first} đến với SurveySpark! 🎉</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4A4672">Tài khoản của bạn đã được tạo. Bấm nút bên dưới để <b style="color:#2B2758">xác nhận email</b> và nhận ngay
      <b style="color:#B45309">${welcomePoints} điểm chào mừng</b>.</p>
    ${button(link, 'Xác nhận email & nhận điểm')}
    <p style="margin:0 0 24px 0;font-size:12px;color:#7C789F">Liên kết có hiệu lực trong 7 ngày.</p>
    <div style="border-top:1px solid #EDE9FF;padding-top:18px;font-size:13px;font-weight:700;color:#7A66F0;text-transform:uppercase;letter-spacing:.06em">Bắt đầu trong 3 bước</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${steps}</table>
    <p style="margin:20px 0 0 0;font-size:13px;line-height:1.6;color:#7C789F">Nút không bấm được? Dán liên kết này vào trình duyệt:<br><a href="${link}" style="color:#7A66F0;word-break:break-all">${link}</a></p>`;
  const info = await getTransport().sendMail({
    from: { name: 'SurveySpark', address: process.env.GMAIL_USER ?? 'test@surveyspark.local' },
    to,
    subject: `Xác nhận email để nhận ${welcomePoints} điểm chào mừng ✨`,
    html: layout('Chào mừng đến với SurveySpark', body, base),
    text: `Chào ${name}!\n\nTài khoản SurveySpark của bạn đã được tạo. Mở liên kết sau để xác nhận email và nhận ${welcomePoints} điểm chào mừng (hiệu lực 7 ngày):\n${link}\n\nNếu không phải bạn đăng ký, hãy bỏ qua email này.`,
  });
  if (process.env.MAIL_TEST_JSON) {
    const { promises: fs } = await import('fs');
    await fs.writeFile('/tmp/last-mail.json', (info as { message: string }).message);
  }
  return { sent: true as const };
}

/* ---------------- THANH TOÁN ---------------- */

async function send(to: string | string[], subject: string, html: string, text: string) {
  if (!mailEnabled() && !process.env.MAIL_TEST_JSON) return false;
  const info = await getTransport().sendMail({
    from: { name: 'SurveySpark', address: process.env.GMAIL_USER ?? 'test@surveyspark.local' },
    to, subject, html, text,
  });
  if (process.env.MAIL_TEST_JSON) {
    const { promises: fs } = await import('fs');
    await fs.writeFile('/tmp/last-mail.json', (info as { message: string }).message);
  }
  return true;
}

export async function payToken(purchaseId: string) {
  return new SignJWT({ pid: purchaseId, p: 'pay' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('14d').sign(secret);
}
export async function readPayToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.p === 'pay' && typeof payload.pid === 'string' ? payload.pid : null;
  } catch {
    return null;
  }
}

type P = { id: string; ref: string; pack: string; price: number; points: number; premiumDays: number; claimedAt?: number; at: number; status: string; note?: string };
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';

function row(k: string, v: string) {
  return `<tr><td style="padding:7px 0;color:#7C789F;font-size:14px;width:150px">${k}</td><td style="padding:7px 0;font-size:14px;font-weight:600">${v}</td></tr>`;
}

/** Gửi admin: có người báo đã chuyển khoản -> nút duyệt / từ chối. */
export async function sendAdminPaymentEmail(p: P, buyer: { name: string; email: string }) {
  const to = (process.env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!to.length) return false;
  const base = await baseUrl();
  const t = encodeURIComponent(await payToken(p.id));
  const link = `${base}/quan-tri/thanh-toan?t=${t}`;
  const body = `
    <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:800">💳 Có người báo đã chuyển khoản</h1>
    <p style="margin:0 0 16px 0;font-size:14px;color:#4A4672">Hãy mở app ngân hàng kiểm tra có giao dịch khớp <b>số tiền</b> và <b>nội dung</b> bên dưới chưa, rồi bấm duyệt.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EDE9FF;border-bottom:1px solid #EDE9FF;margin-bottom:6px">
      ${row('Người mua', `${esc(buyer.name)}<br><span style="font-weight:400;color:#4A4672">${esc(buyer.email)}</span>`)}
      ${row('Gói', esc(p.pack))}
      ${row('Số tiền', `<span style="color:#B45309">${vnd(p.price)}</span>`)}
      ${row('Nội dung CK', `<span style="font-family:monospace;font-size:16px;color:#7A66F0">${esc(p.ref)}</span>`)}
      ${row('Báo lúc', new Date(p.claimedAt ?? p.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }))}
    </table>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px 0"><tr>
      <td style="border-radius:999px;background:#059669"><a href="${link}&d=approved" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:700;color:#fff;text-decoration:none">✅ Đã nhận tiền – Kích hoạt</a></td>
      <td width="12"></td>
      <td style="border-radius:999px;background:#FDECEC"><a href="${link}&d=rejected" style="display:inline-block;padding:14px 22px;font-size:15px;font-weight:700;color:#B91C1C;text-decoration:none">Chưa nhận được</a></td>
    </tr></table>
    <p style="margin:12px 0 0 0;font-size:12px;color:#7C789F">Bấm nút sẽ mở trang xác nhận, bạn bấm thêm 1 lần nữa để chốt (tránh bấm nhầm). Liên kết hiệu lực 14 ngày. Hoặc xử lý tại ${base}/admin.</p>`;
  return send(
    to,
    `[SurveySpark] ${buyer.name} báo chuyển ${vnd(p.price)} – ${p.ref}`,
    layout('Xác nhận thanh toán', body, base, 'Email tự động gửi cho quản trị viên SurveySpark.'),
    `${buyer.name} (${buyer.email}) báo đã chuyển ${vnd(p.price)} cho "${p.pack}", nội dung ${p.ref}.\nDuyệt: ${link}&d=approved\nTừ chối: ${link}&d=rejected`,
  );
}

/** Gửi người mua: kết quả duyệt. */
export async function sendPurchaseResultEmail(p: P, buyer: { name: string; email: string }) {
  const base = await baseUrl();
  const ok = p.status === 'approved';
  const first = esc(buyer.name.split(' ').filter(Boolean).slice(-1)[0] ?? buyer.name);
  const perks = [p.points ? `+${p.points} điểm vào ví` : '', p.premiumDays ? `Premium ${p.premiumDays} ngày (lọc trường/ngành, 10 khảo sát cùng lúc, đẩy tin miễn phí, 40 phiếu/ngày)` : ''].filter(Boolean);
  const body = ok
    ? `<h1 style="margin:0 0 10px 0;font-size:24px;font-weight:800">Thanh toán thành công 🎉</h1>
       <p style="margin:0;font-size:15px;line-height:1.65;color:#4A4672">Chào ${first}, shop đã nhận được ${vnd(p.price)} (mã ${esc(p.ref)}). Gói <b style="color:#2B2758">${esc(p.pack)}</b> đã được kích hoạt:</p>
       <ul style="font-size:15px;line-height:1.7;color:#2B2758;padding-left:20px">${perks.map((x) => `<li>${x}</li>`).join('')}</ul>
       ${button(`${base}/quan-ly/tao`, 'Đăng khảo sát ngay')}`
    : `<h1 style="margin:0 0 10px 0;font-size:24px;font-weight:800">Chưa xác nhận được thanh toán</h1>
       <p style="margin:0;font-size:15px;line-height:1.65;color:#4A4672">Chào ${first}, shop chưa thấy giao dịch ${vnd(p.price)} với nội dung <b>${esc(p.ref)}</b> cho gói ${esc(p.pack)}${p.note ? ` (${esc(p.note)})` : ''}.</p>
       <p style="font-size:15px;line-height:1.65;color:#4A4672">Nếu bạn đã chuyển, hãy gửi ảnh chụp giao dịch qua Zalo <b>0816133458</b> để được hỗ trợ ngay.</p>
       ${button(`${base}/nang-cap`, 'Xem lại gói')}`;
  return send(
    buyer.email,
    ok ? `✅ Đã kích hoạt ${p.pack} – SurveySpark` : `Chưa xác nhận được thanh toán ${p.ref} – SurveySpark`,
    layout(ok ? 'Thanh toán thành công' : 'Thanh toán chưa xác nhận', body, base, `Cần hỗ trợ? Liên hệ Zalo 0816133458 · <a href="${base}" style="color:#7A66F0">SurveySpark</a>`),
    ok ? `Gói ${p.pack} đã được kích hoạt. ${perks.join('; ')}.` : `Chưa xác nhận được thanh toán ${p.ref}. Liên hệ Zalo 0816133458.`,
  );
}

/* ---------------- QUÊN MẬT KHẨU ---------------- */

/** Link đặt lại mật khẩu: hết hạn sau 1 giờ và chỉ dùng được 1 lần (gắn với mật khẩu hiện tại, đổi xong link cũ tự vô hiệu). */
const passStamp = async (passHash: string) => (await import('crypto')).createHash('sha256').update(passHash).digest('hex').slice(0, 16);

export async function resetToken(uid: string, passHash: string) {
  return new SignJWT({ uid, p: 'reset', v: await passStamp(passHash) }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h').sign(secret);
}
export async function readResetToken(token: string): Promise<{ uid: string; v: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.p === 'reset' && typeof payload.uid === 'string' && typeof payload.v === 'string' ? { uid: payload.uid, v: payload.v } : null;
  } catch {
    return null;
  }
}
export async function stampMatches(passHash: string, v: string) {
  return (await passStamp(passHash)) === v;
}

export async function sendResetEmail(to: string, name: string, uid: string, passHash: string) {
  const base = await baseUrl();
  const link = `${base}/dat-lai-mat-khau?t=${encodeURIComponent(await resetToken(uid, passHash))}`;
  const first = esc(name.split(' ').filter(Boolean).slice(-1)[0] ?? name);
  const body = `<h1 style="margin:0 0 10px 0;font-size:24px;font-weight:800">Đặt lại mật khẩu</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4A4672">Chào ${first}, bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu SurveySpark cho email này. Bấm nút dưới đây để chọn mật khẩu mới. Link có hiệu lực trong <b style="color:#2B2758">1 giờ</b> và chỉ dùng được 1 lần.</p>
    ${button(link, 'Đặt mật khẩu mới')}
    <p style="margin:14px 0 0 0;font-size:13px;line-height:1.6;color:#7C789F">Nếu bạn không yêu cầu, cứ bỏ qua email này. Mật khẩu hiện tại vẫn giữ nguyên.</p>`;
  return send(
    to,
    'Đặt lại mật khẩu SurveySpark',
    layout('Đặt lại mật khẩu', body, base, `Email tự động từ <a href="${base}" style="color:#7A66F0">SurveySpark</a>. Không chia sẻ link này cho ai.`),
    `Đặt lại mật khẩu SurveySpark (hiệu lực 1 giờ): ${link}`,
  );
}
