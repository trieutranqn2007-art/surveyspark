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

function layout(title: string, body: string, base: string) {
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#F3F1FF;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#17163B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F1FF;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="padding:0 8px 18px 8px;font-size:22px;font-weight:800;letter-spacing:-.3px">
    <span style="color:#7B61FF;font-size:24px">✦</span> Survey<span style="color:#E455C5">Spark</span>
  </td></tr>
  <tr><td style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 10px 40px -12px rgba(99,71,245,.25)">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="background:linear-gradient(90deg,#6347F5,#7B61FF,#E455C5);background-color:#7B61FF;height:8px;line-height:8px;font-size:0">&nbsp;</td></tr>
      <tr><td style="padding:32px 32px 28px 32px">${body}</td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:#7D7BA3;text-align:center">
    Bạn nhận email này vì vừa đăng ký tài khoản tại <a href="${base}" style="color:#6347F5">SurveySpark</a>.<br>
    Nếu không phải bạn, hãy bỏ qua email này. Tài khoản chưa xác nhận sẽ không nhận được điểm.
  </td></tr>
</table></td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px 0"><tr><td style="border-radius:999px;background:#6347F5;background-image:linear-gradient(90deg,#6347F5,#E455C5)">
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
    .map(([n, t, d]) => `<tr><td width="40" valign="top" style="padding:8px 0"><div style="width:30px;height:30px;line-height:30px;border-radius:10px;background:#F3F1FF;color:#6347F5;font-weight:800;text-align:center;font-size:14px">${n}</div></td>
      <td style="padding:8px 0"><div style="font-weight:700;font-size:15px">${t}</div><div style="font-size:14px;color:#4A4870;line-height:1.5">${d}</div></td></tr>`)
    .join('');
  const body = `
    <h1 style="margin:0 0 10px 0;font-size:26px;line-height:1.25;font-weight:800">Chào mừng ${first} đến với SurveySpark! 🎉</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4A4870">Tài khoản của bạn đã được tạo. Bấm nút bên dưới để <b style="color:#17163B">xác nhận email</b> và nhận ngay
      <b style="color:#B45309">${welcomePoints} điểm chào mừng</b>.</p>
    ${button(link, 'Xác nhận email & nhận điểm')}
    <p style="margin:0 0 24px 0;font-size:12px;color:#7D7BA3">Liên kết có hiệu lực trong 7 ngày.</p>
    <div style="border-top:1px solid #E9E5FF;padding-top:18px;font-size:13px;font-weight:700;color:#6347F5;text-transform:uppercase;letter-spacing:.06em">Bắt đầu trong 3 bước</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${steps}</table>
    <p style="margin:20px 0 0 0;font-size:13px;line-height:1.6;color:#7D7BA3">Nút không bấm được? Dán liên kết này vào trình duyệt:<br><a href="${link}" style="color:#6347F5;word-break:break-all">${link}</a></p>`;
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
