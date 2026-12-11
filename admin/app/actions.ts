'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { mutate, readDB, audit, ActionError, type AdminDB } from '@/lib/db';
import { createSession, destroySession, sessionId } from '@/lib/auth';
import type { User } from '@/lib/shared/types';
import { RULES, tx, notify, addRep, approveResponse, rejectResponse, lockUser, checkTarget } from '@/lib/shared/rules';

export type Result = { ok: boolean; msg: string; at?: number } | null;

const s = (f: FormData, k: string, max = 300) => String(f.get(k) ?? '').trim().slice(0, max);
const n = (f: FormData, k: string) => Number(String(f.get(k) ?? '').replace(/[^\d-]/g, ''));
function fail(m: string): never { throw new ActionError(m); }

async function run(fn: () => Promise<string>, paths: string[] = []): Promise<Result> {
  try {
    const msg = await fn();
    for (const p of ['/', ...paths]) revalidatePath(p, 'layout');
    return { ok: true, msg, at: Date.now() };
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, msg: e.message, at: Date.now() };
    if ((e as { digest?: string })?.digest?.startsWith('NEXT_REDIRECT')) throw e;
    console.error(e);
    return { ok: false, msg: 'Có lỗi xảy ra, vui lòng thử lại.', at: Date.now() };
  }
}

/** Kiểm tra quyền NGAY TRONG lượt ghi, trên dữ liệu mới nhất. */
function asAdmin(db: AdminDB, id: string | null): User {
  const a = id ? db.users[id] : undefined;
  if (!a || a.role !== 'admin' || a.banned) fail('Phiên quản trị đã hết hạn hoặc bạn không còn quyền admin.');
  return a;
}

/* ---------------- ĐĂNG NHẬP ---------------- */

const attempts = new Map<string, number[]>();

export async function login(_: Result, f: FormData): Promise<Result> {
  const email = s(f, 'email').toLowerCase();
  const password = String(f.get('password') ?? '');
  const recent = (attempts.get(email) ?? []).filter((t) => Date.now() - t < 15 * 60_000);
  if (recent.length >= 5) return { ok: false, msg: 'Sai quá 5 lần. Đợi 15 phút rồi thử lại.' };
  await new Promise((r) => setTimeout(r, 500));
  const db = await readDB();
  const u = Object.values(db.users).find((x) => x.email === email && !x.deletedAt);
  const good = !!u && (await bcrypt.compare(password, u.passHash));
  if (!good || !u) {
    attempts.set(email, [...recent, Date.now()]);
    return { ok: false, msg: 'Email hoặc mật khẩu không đúng.' };
  }
  if (u.role !== 'admin') return { ok: false, msg: 'Tài khoản này không có quyền quản trị. Nhận quyền bằng mã ADMIN_KEY trong app người dùng (trang /admin) trước.' };
  if (u.banned) return { ok: false, msg: 'Tài khoản đã bị đình chỉ.' };
  attempts.delete(email);
  await createSession(u.id);
  await mutate((d) => audit(d, u, 'Đăng nhập', 'Trang quản trị'));
  redirect('/');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}

/* ---------------- NGƯỜI DÙNG ---------------- */

export async function userAction(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const id = s(f, 'id');
  const op = s(f, 'op');
  const note = s(f, 'note', 200);
  return run(async () =>
    mutate((db) => {
      const a = asAdmin(db, sid);
      const u = db.users[id];
      if (!u || u.deletedAt) fail('Không tìm thấy người dùng.');
      const label = `${u.name} (${u.email})`;
      switch (op) {
        case 'points': {
          const v = n(f, 'value');
          if (!v || Math.abs(v) > 100000) fail('Nhập số điểm khác 0 (có thể âm để trừ).');
          if (!note) fail('Ghi lý do để người dùng hiểu vì sao điểm thay đổi.');
          tx(db, u.id, v, 'admin', `Admin: ${note}`);
          notify(db, u.id, `${v > 0 ? '+' : ''}${v} điểm từ admin: ${note}.`, v > 0 ? 'good' : 'warn', '/ho-so');
          audit(db, a, 'Điều chỉnh điểm', label, `${v > 0 ? '+' : ''}${v} · ${note}`);
          return `Đã ${v > 0 ? 'cộng' : 'trừ'} ${Math.abs(v)} điểm. Số dư mới: ${u.points}.`;
        }
        case 'premium': {
          const days = n(f, 'value');
          if (!days || days < -365 || days > 365) fail('Nhập số ngày từ 1 tới 365 (âm để rút bớt).');
          const base = Math.max(Date.now(), u.premiumUntil ?? 0);
          u.premiumUntil = base + days * 86400000;
          if (u.premiumUntil <= Date.now()) u.premiumUntil = undefined;
          if (days > 0) notify(db, u.id, `👑 Admin tặng bạn ${days} ngày Premium${note ? ': ' + note : ''}.`, 'good', '/nang-cap');
          audit(db, a, days > 0 ? 'Tặng Premium' : 'Rút Premium', label, `${days} ngày${note ? ' · ' + note : ''}`);
          return days > 0 ? `Đã thêm ${days} ngày Premium.` : `Đã rút ${-days} ngày Premium.`;
        }
        case 'endPremium':
          u.premiumUntil = undefined;
          audit(db, a, 'Huỷ Premium', label, note);
          return 'Đã huỷ Premium.';
        case 'rep': {
          const v = n(f, 'value');
          if (!(v >= 0 && v <= RULES.rep.max)) fail(`Uy tín phải từ 0 tới ${RULES.rep.max}.`);
          const old = u.reputation;
          u.reputation = v;
          audit(db, a, 'Đặt uy tín', label, `${old} → ${v}${note ? ' · ' + note : ''}`);
          return `Uy tín: ${old} → ${v}.`;
        }
        case 'lock': {
          const days = n(f, 'value') || 3;
          if (!note) fail('Ghi lý do khoá (người dùng sẽ thấy).');
          lockUser(db, u, days * 86400000, `Admin: ${note}`);
          audit(db, a, 'Khoá nhận điểm', label, `${days} ngày · ${note}`);
          return `Đã khoá nhận điểm ${days} ngày.`;
        }
        case 'unlock':
          u.lockedUntil = undefined;
          notify(db, u.id, '🔓 Admin đã mở khoá tài khoản của bạn.', 'good');
          audit(db, a, 'Mở khoá', label, note);
          return 'Đã mở khoá.';
        case 'ban':
          if (u.id === a.id) fail('Không thể tự đình chỉ chính mình.');
          if (!note) fail('Ghi lý do đình chỉ.');
          u.banned = true;
          u.banReason = note;
          for (const sv of Object.values(db.surveys)) if (sv.ownerId === u.id && sv.status === 'active') sv.status = 'paused';
          notify(db, u.id, `Tài khoản đã bị đình chỉ: ${note}`, 'bad');
          audit(db, a, 'Đình chỉ', label, note);
          return 'Đã đình chỉ tài khoản và tạm dừng các khảo sát đang chạy của họ.';
        case 'unban':
          u.banned = false;
          u.banReason = undefined;
          u.lockCount = 0;
          notify(db, u.id, '✅ Tài khoản đã được khôi phục.', 'good');
          audit(db, a, 'Gỡ đình chỉ', label, note);
          return 'Đã gỡ đình chỉ.';
        case 'role':
          if (u.id === a.id) fail('Không thể tự đổi quyền của chính mình.');
          u.role = u.role === 'admin' ? 'user' : 'admin';
          audit(db, a, u.role === 'admin' ? 'Cấp quyền admin' : 'Thu hồi quyền admin', label);
          return u.role === 'admin' ? 'Đã cấp quyền admin.' : 'Đã thu hồi quyền admin.';
        case 'verify':
          u.emailVerified = true;
          if (u.welcomePending) {
            u.welcomePending = false;
            tx(db, u.id, RULES.welcomePoints, 'welcome', 'Điểm chào mừng (admin xác nhận email)');
          }
          audit(db, a, 'Xác nhận email thủ công', label);
          return 'Đã xác nhận email.';
        case 'revokeStrike': {
          const i = n(f, 'value');
          const st = u.strikes[i];
          if (!st || st.revoked) fail('Cảnh cáo không tồn tại hoặc đã gỡ.');
          st.revoked = true;
          notify(db, u.id, `🌱 Admin đã gỡ 1 cảnh cáo: “${st.reason}”.`, 'good', '/ho-so');
          audit(db, a, 'Gỡ cảnh cáo', label, st.reason);
          return 'Đã gỡ cảnh cáo.';
        }
        case 'profile': {
          const name = s(f, 'name', 60), school = s(f, 'school', 120), major = s(f, 'major', 120);
          if (name.length < 2) fail('Tên quá ngắn.');
          const before = `${u.name} / ${u.school} / ${u.major}`;
          Object.assign(u, { name, school, major });
          audit(db, a, 'Sửa hồ sơ', label, `${before} → ${name} / ${school} / ${major}`);
          return 'Đã lưu hồ sơ.';
        }
        case 'message': {
          if (note.length < 3) fail('Nhập nội dung tin nhắn.');
          notify(db, u.id, `📩 Admin: ${note}`, 'info');
          audit(db, a, 'Gửi thông báo riêng', label, note);
          return 'Đã gửi thông báo.';
        }
        default:
          fail('Thao tác không hợp lệ.');
      }
    }),
  );
}

/* ---------------- KHẢO SÁT ---------------- */

export async function surveyAction(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const id = s(f, 'id');
  const op = s(f, 'op');
  const note = s(f, 'note', 200);
  return run(async () =>
    mutate((db) => {
      const a = asAdmin(db, sid);
      const sv = db.surveys[id];
      if (!sv) fail('Không tìm thấy khảo sát.');
      const label = `“${sv.title}”`;
      switch (op) {
        case 'hide':
          sv.status = 'hidden';
          sv.hiddenReason = note || 'Admin ẩn để xem xét';
          notify(db, sv.ownerId, `Khảo sát ${label} đang bị ẩn: ${sv.hiddenReason}.`, 'warn', `/quan-ly/${sv.id}`);
          audit(db, a, 'Ẩn khảo sát', label, note);
          return 'Đã ẩn khảo sát khỏi bảng tin.';
        case 'activate':
          sv.status = 'active';
          sv.hiddenReason = undefined;
          sv.reports = []; // admin đã xem xét: báo cáo cũ không còn giá trị
          notify(db, sv.ownerId, `✅ Khảo sát ${label} đã được admin cho chạy lại.`, 'good', `/quan-ly/${sv.id}`);
          audit(db, a, 'Cho chạy lại khảo sát', label);
          return 'Khảo sát đã chạy lại.';
        case 'pause':
          sv.status = 'paused';
          audit(db, a, 'Tạm dừng khảo sát', label, note);
          return 'Đã tạm dừng.';
        case 'close':
          sv.status = 'closed';
          sv.hiddenReason = note || undefined;
          notify(db, sv.ownerId, `Khảo sát ${label} đã bị admin đóng${note ? ': ' + note : ''}.`, 'warn', `/quan-ly/${sv.id}`);
          audit(db, a, 'Đóng khảo sát', label, note);
          return 'Đã đóng khảo sát.';
        case 'clearReports':
          sv.reports = [];
          audit(db, a, 'Xoá báo cáo', label);
          return 'Đã xoá các báo cáo.';
        case 'boost': {
          const days = n(f, 'value') || 1;
          sv.boostedUntil = Math.max(Date.now(), sv.boostedUntil ?? 0) + days * 86400000;
          notify(db, sv.ownerId, `🚀 Admin đẩy khảo sát ${label} lên đầu bảng tin ${days} ngày.`, 'good', `/quan-ly/${sv.id}`);
          audit(db, a, 'Đẩy khảo sát', label, `${days} ngày`);
          return `Đã đẩy ${days} ngày.`;
        }
        case 'edit': {
          const title = s(f, 'title', 120), target = n(f, 'target'), description = s(f, 'description', 1000);
          if (title.length < 5) fail('Tiêu đề quá ngắn.');
          if (!(target >= 1 && target <= 10000)) fail('Số phiếu mục tiêu không hợp lệ.');
          const dl = s(f, 'deadline');
          sv.title = title; sv.target = target; sv.description = description;
          sv.deadline = dl ? new Date(dl + 'T23:59:59+07:00').getTime() : undefined;
          checkTarget(db, sv);
          audit(db, a, 'Sửa khảo sát', `“${title}”`);
          return 'Đã lưu thay đổi.';
        }
        default:
          fail('Thao tác không hợp lệ.');
      }
    }),
  );
}

/* ---------------- PHIẾU ĐIỀN & KHIẾU NẠI ---------------- */

export async function responseAction(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const ids = f.getAll('ids').map(String).slice(0, 500);
  const op = s(f, 'op');
  const reason = s(f, 'reason', 200);
  return run(async () =>
    mutate((db) => {
      const a = asAdmin(db, sid);
      if (!ids.length) fail('Chọn ít nhất một phiếu.');
      if (op === 'reject' && reason.length < 5) fail('Ghi lý do loại phiếu (người điền sẽ thấy).');
      let c = 0;
      for (const id of ids) {
        const r = db.responses[id];
        if (!r || r.status !== 'pending') continue;
        if (op === 'approve') approveResponse(db, r);
        else if (op === 'reject') rejectResponse(db, r, `Admin: ${reason}`, false);
        c++;
      }
      if (!c) fail('Không có phiếu nào đang chờ duyệt trong số đã chọn.');
      audit(db, a, op === 'approve' ? 'Duyệt phiếu' : 'Loại phiếu', `${c} phiếu`, reason);
      return `Đã ${op === 'approve' ? 'duyệt' : 'loại'} ${c} phiếu.`;
    }),
  );
}

export async function disputeAction(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const id = s(f, 'id');
  const decision = s(f, 'op') as 'upheld' | 'overturned';
  const note = s(f, 'note', 300);
  return run(async () =>
    mutate((db) => {
      const a = asAdmin(db, sid);
      const r = db.responses[id];
      if (!r?.dispute || r.dispute.status !== 'open') fail('Khiếu nại không tồn tại hoặc đã được xử lý.');
      if (decision !== 'upheld' && decision !== 'overturned') fail('Chọn quyết định.');
      if (note.length < 5) fail('Ghi nhận xét ngắn (người khiếu nại sẽ thấy).');
      r.dispute.status = decision;
      r.dispute.resolvedAt = Date.now();
      r.dispute.adminNote = note;
      const u = db.users[r.userId];
      const owner = db.users[r.ownerId];
      const sv = db.surveys[r.surveyId];
      if (decision === 'overturned') {
        r.status = 'approved';
        tx(db, r.ownerId, -(r.cost ?? r.reward), 'dispute', `Khiếu nại thành công: thu lại điểm phiếu ${r.token}`);
        tx(db, r.userId, r.reward, 'dispute', `Khiếu nại thành công: ${sv?.title ?? ''}`);
        if (u) {
          const st = u.strikes.find((x) => x.responseId === r.id && !x.revoked);
          if (st) st.revoked = true;
          addRep(u, -RULES.rep.reject + RULES.rep.approve);
          u.rejectedCount = Math.max(0, u.rejectedCount - 1);
          u.approvedCount++;
          notify(db, u.id, `⚖️ Khiếu nại thành công! +${r.reward} điểm, cảnh cáo đã được gỡ. ${note}`, 'good', '/ho-so');
        }
        if (owner) {
          addRep(owner, RULES.rep.disputeOverturnOwner);
          notify(db, owner.id, `⚖️ Admin đã đảo quyết định loại phiếu ${r.token}. Uy tín bị trừ ${-RULES.rep.disputeOverturnOwner}. ${note}`, 'bad', `/quan-ly/${r.surveyId}`);
        }
      } else if (u) notify(db, u.id, `⚖️ Khiếu nại phiếu ${r.token} không được chấp nhận. ${note}`, 'info', '/ho-so');
      audit(db, a, decision === 'overturned' ? 'Chấp nhận khiếu nại' : 'Bác khiếu nại', `Phiếu ${r.token}`, note);
      return decision === 'overturned' ? 'Đã đảo quyết định: người điền được cộng điểm.' : 'Đã giữ nguyên quyết định loại phiếu.';
    }),
  );
}

/* ---------------- THANH TOÁN ---------------- */

/** Nhờ app người dùng gửi email kết quả (app đó giữ thông tin Gmail). Lỗi gửi mail không chặn việc duyệt. */
async function mailResult(purchaseId: string) {
  const url = process.env.USER_APP_URL, key = process.env.INTERNAL_KEY;
  if (!url || !key) return false;
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/api/internal/purchase-mail`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-key': key }, body: JSON.stringify({ id: purchaseId }), cache: 'no-store',
    });
    return r.ok;
  } catch (e) {
    console.error('[mail] internal call failed', e);
    return false;
  }
}

export async function purchaseAction(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const id = s(f, 'id');
  const op = s(f, 'op') as 'approved' | 'rejected';
  const note = s(f, 'note', 200);
  return run(async () => {
    const msg = await mutate((db) => {
      const a = asAdmin(db, sid);
      const p = db.purchases[id];
      if (!p) fail('Không tìm thấy đơn.');
      if (op !== 'approved' && op !== 'rejected') fail('Chọn duyệt hoặc từ chối.');
      if (p.status === 'approved' || p.status === 'rejected') fail(`Đơn ${p.ref} đã được xử lý trước đó.`);
      if (p.status === 'cancelled') fail(`Người mua đã huỷ đơn ${p.ref}.`);
      if (op === 'rejected' && !note) fail('Ghi lý do từ chối (người mua sẽ thấy).');
      p.status = op;
      p.decidedAt = Date.now();
      p.decidedBy = a.id;
      p.note = note || undefined;
      const u = db.users[p.userId];
      if (op === 'approved' && u) {
        tx(db, u.id, p.points, 'purchase', p.pack);
        if (p.premiumDays) u.premiumUntil = Math.max(Date.now(), u.premiumUntil ?? 0) + p.premiumDays * 86400000;
        notify(db, u.id, `💜 “${p.pack}” đã kích hoạt: +${p.points} điểm${p.premiumDays ? `, Premium ${p.premiumDays} ngày` : ''}.`, 'good', '/nang-cap');
      } else if (u) notify(db, u.id, `Yêu cầu “${p.pack}” (${p.ref}) chưa được xác nhận: ${note}`, 'warn', '/nang-cap');
      audit(db, a, op === 'approved' ? 'Duyệt thanh toán' : 'Từ chối thanh toán', `${p.ref} · ${u?.email ?? ''}`, `${p.pack} · ${p.price.toLocaleString('vi-VN')}đ${note ? ' · ' + note : ''}`);
      return op === 'approved' ? `Đã duyệt ${p.ref}: +${p.points} điểm cho ${u?.name ?? 'người mua'}.` : `Đã từ chối ${p.ref}.`;
    });
    const mailed = await mailResult(id);
    return msg + (mailed ? ' Email đã gửi cho người mua.' : '');
  });
}

/* ---------------- THÔNG BÁO HÀNG LOẠT ---------------- */

export async function broadcast(_: Result, f: FormData): Promise<Result> {
  const sid = await sessionId();
  const text = s(f, 'text', 280);
  const segment = s(f, 'segment');
  const tone = (['info', 'good', 'warn'].includes(s(f, 'tone')) ? s(f, 'tone') : 'info') as 'info' | 'good' | 'warn';
  const href = s(f, 'href', 200);
  return run(async () =>
    mutate((db) => {
      const a = asAdmin(db, sid);
      if (text.length < 5) fail('Nội dung quá ngắn.');
      if (href && !href.startsWith('/')) fail('Liên kết phải là đường dẫn trong app, bắt đầu bằng / (ví dụ /nang-cap).');
      const now = Date.now();
      const targets = Object.values(db.users).filter((u) => {
        if (u.deletedAt || u.banned) return false;
        if (segment === 'premium') return !!u.premiumUntil && u.premiumUntil > now;
        if (segment === 'free') return !(u.premiumUntil && u.premiumUntil > now);
        if (segment === 'owners') return Object.values(db.surveys).some((x) => x.ownerId === u.id);
        if (segment === 'new7') return now - u.createdAt < 7 * 86400000;
        if (segment === 'unverified') return !u.emailVerified;
        return true;
      });
      if (!targets.length) fail('Nhóm này chưa có ai.');
      for (const u of targets) notify(db, u.id, `📣 ${text}`, tone, href || undefined);
      audit(db, a, 'Gửi thông báo hàng loạt', `${targets.length} người (${segment || 'tất cả'})`, text);
      return `Đã gửi tới ${targets.length} người.`;
    }),
  );
}
