'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { mutate, ActionError } from '@/lib/db';
import { createSession, destroySession, sessionUserId, deviceId, ipHash } from '@/lib/auth';
import { mailEnabled, sendWelcomeEmail, readVerifyToken } from '@/lib/mail';
import type { DB, Gender, Region, Survey, User } from '@/lib/types';
import {
  RULES, uid, token6, tx, notify, addRep, approveResponse, rejectResponse, isLocked, isPremium,
  matches, todayCount, sharesDevice, validFormUrl, buildFormLink, surveyCounts, lockUser, PACKS,
} from '@/lib/rules';

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? '').trim().slice(0, max);

async function guard<T>(fn: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, error: e.message };
    if ((e as { digest?: string })?.digest?.startsWith('NEXT_REDIRECT')) throw e;
    console.error(e);
    return { ok: false, error: 'Có lỗi xảy ra, vui lòng thử lại.' };
  }
}

function fail(msg: string): never {
  throw new ActionError(msg);
}

function me(db: DB, id: string | null, opts: { allowLocked?: boolean } = {}): User {
  if (!id) fail('Bạn cần đăng nhập.');
  const u = db.users[id];
  if (!u) fail('Phiên đăng nhập không hợp lệ.');
  if (u.banned) fail('Tài khoản đã bị đình chỉ: ' + (u.banReason ?? ''));
  if (!opts.allowLocked && isLocked(u)) fail(`Tài khoản đang bị khoá nhận điểm tới ${new Date(u.lockedUntil!).toLocaleString('vi-VN')}.`);
  return u;
}

function admin(db: DB, id: string | null) {
  const u = me(db, id, { allowLocked: true });
  if (u.role !== 'admin') fail('Chỉ admin mới làm được thao tác này.');
  return u;
}

/* ---------------- AUTH ---------------- */

export async function register(_: unknown, f: FormData): Promise<Result> {
  const r = await guard(async () => {
    const email = str(f, 'email').toLowerCase();
    const password = String(f.get('password') ?? '');
    const name = str(f, 'name', 60);
    const school = str(f, 'school', 120);
    const major = str(f, 'major', 120);
    const year = str(f, 'year', 10);
    const gender = str(f, 'gender', 10) as Gender;
    const region = str(f, 'region', 10) as Region;
    const birthYear = Number(f.get('birthYear'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Email không hợp lệ.');
    if (password.length < 8) fail('Mật khẩu cần ít nhất 8 ký tự.');
    if (name.length < 2) fail('Vui lòng nhập họ tên.');
    if (!school || !major) fail('Vui lòng nhập trường và ngành học.');
    if (!['1', '2', '3', '4', '5', 'sau-dh'].includes(year)) fail('Chọn năm học.');
    if (!['nam', 'nu', 'khac'].includes(gender)) fail('Chọn giới tính.');
    if (!['bac', 'trung', 'nam'].includes(region)) fail('Chọn khu vực.');
    if (!(birthYear >= 1960 && birthYear <= new Date().getFullYear() - 15)) fail('Năm sinh không hợp lệ (cần từ 15 tuổi trở lên).');
    if (f.get('agree') !== 'on') fail('Bạn cần đồng ý với Quy định cộng đồng.');
    const passHash = await bcrypt.hash(password, 10);
    const dev = await deviceId();
    const ip = await ipHash();
    const id = await mutate((db) => {
      if (Object.values(db.users).some((u) => u.email === email)) fail('Email này đã được đăng ký.');
      const recent = (db.signups[ip] ?? []).filter((t) => Date.now() - t < 86400000);
      if (recent.length >= RULES.signupPerIpPerDay) fail('Mạng này đã tạo quá nhiều tài khoản hôm nay, vui lòng thử lại vào ngày mai hoặc dùng mạng khác.');
      if (dev !== 'unknown' && Object.values(db.users).filter((u) => u.deviceIds.includes(dev)).length >= RULES.accountsPerDevice)
        fail('Thiết bị này đã có tài khoản. Mỗi người chỉ được 1 tài khoản, hãy đăng nhập lại tài khoản cũ.');
      db.signups[ip] = [...recent, Date.now()];
      const user: User = {
        id: uid('u'), email, passHash, name, school, major, year, gender, region, birthYear,
        role: 'user',
        createdAt: Date.now(), points: 0, reputation: RULES.rep.start, strikes: [], lockCount: 0,
        deviceIds: [dev], ipHash: ip, approvedCount: 0, rejectedCount: 0, avatarHue: Math.floor(Math.random() * 360),
      };
      db.users[user.id] = user;
      // cảnh báo admin nếu thiết bị đã gắn với tài khoản khác
      const twins = Object.values(db.users).filter((u) => u.id !== user.id && u.deviceIds.includes(dev));
      if (twins.length && dev !== 'unknown') {
        for (const a of Object.values(db.users).filter((x) => x.role === 'admin'))
          notify(db, a.id, `🔍 Tài khoản ${email} tạo trên cùng thiết bị với ${twins.map((t) => t.email).join(', ')}.`, 'warn', '/admin');
      } else if (mailEnabled()) {
        user.welcomePending = true; // tặng điểm khi bấm link xác nhận trong email
      } else {
        tx(db, user.id, RULES.welcomePoints, 'welcome', 'Quà chào mừng');
      }
      notify(
        db, user.id,
        twins.length ? `Chào mừng ${name}! Điền khảo sát để tích điểm nhé ✨`
          : mailEnabled() ? `Chào mừng ${name}! Kiểm tra hộp thư ${email} và bấm “Xác nhận email” để nhận ${RULES.welcomePoints} điểm chào mừng ✨`
          : `Chào mừng ${name}! Bạn được tặng ${RULES.welcomePoints} điểm. Điền khảo sát để tích thêm điểm nhé ✨`,
        'good', mailEnabled() ? '/ho-so' : '/khao-sat',
      );
      if (mailEnabled()) user.lastVerifyMailAt = Date.now();
      return user.id;
    });
    await createSession(id);
    // gửi email chào mừng + xác nhận; lỗi gửi mail không làm hỏng việc đăng ký
    try {
      await sendWelcomeEmail(email, name, id, RULES.welcomePoints);
    } catch (e) {
      console.error('[mail] welcome failed', e);
    }
    return { ok: true };
  });
  if (r.ok) redirect('/khao-sat');
  return r;
}

export async function login(_: unknown, f: FormData): Promise<Result> {
  const r = await guard(async () => {
    const email = str(f, 'email').toLowerCase();
    const password = String(f.get('password') ?? '');
    const dev = await deviceId();
    const user = await mutate((db) => {
      const u = Object.values(db.users).find((x) => x.email === email);
      if (!u) fail('Email hoặc mật khẩu không đúng.');
      if (dev !== 'unknown' && !u.deviceIds.includes(dev)) u.deviceIds = [...u.deviceIds, dev].slice(-10);
      return { id: u.id, hash: u.passHash, banned: u.banned, reason: u.banReason };
    });
    if (!(await bcrypt.compare(password, user.hash))) fail('Email hoặc mật khẩu không đúng.');
    if (user.banned) fail('Tài khoản đã bị đình chỉ: ' + (user.reason ?? ''));
    await createSession(user.id);
    return { ok: true };
  });
  if (r.ok) redirect(String(f.get('next') || '/khao-sat'));
  return r;
}

export async function logout() {
  await destroySession();
  redirect('/');
}

export async function updateProfile(_: unknown, f: FormData): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const name = str(f, 'name', 60);
      if (name.length >= 2) u.name = name;
      const school = str(f, 'school', 120); if (school) u.school = school;
      const major = str(f, 'major', 120); if (major) u.major = major;
      const year = str(f, 'year', 10); if (['1', '2', '3', '4', '5', 'sau-dh'].includes(year)) u.year = year;
      const region = str(f, 'region', 10); if (['bac', 'trung', 'nam'].includes(region)) u.region = region as Region;
    });
    return { ok: true };
  });
  revalidatePath('/ho-so');
  return r;
}

/* ---------------- EMAIL VERIFY ---------------- */

export async function verifyEmail(token: string): Promise<Result<{ points: number; already: boolean }>> {
  return guard(async () => {
    const uidFromToken = await readVerifyToken(token);
    if (!uidFromToken) fail('Liên kết xác nhận không hợp lệ hoặc đã hết hạn (7 ngày). Hãy gửi lại email từ trang Hồ sơ.');
    const out = await mutate((db) => {
      const u = db.users[uidFromToken];
      if (!u) fail('Tài khoản không tồn tại.');
      if (u.emailVerified) return { points: 0, already: true };
      u.emailVerified = true;
      let points = 0;
      if (u.welcomePending) {
        u.welcomePending = false;
        tx(db, u.id, RULES.welcomePoints, 'welcome', 'Quà chào mừng: xác nhận email');
        points = RULES.welcomePoints;
      }
      notify(db, u.id, `✅ Email đã được xác nhận${points ? `, +${points} điểm chào mừng` : ''}!`, 'good', '/khao-sat');
      return { points, already: false };
    });
    return { ok: true, ...out };
  });
}

export async function resendVerifyEmail(): Promise<Result> {
  const sid = await sessionUserId();
  return guard(async () => {
    if (!mailEnabled()) fail('Hệ thống chưa bật gửi email.');
    const u = await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      if (u.emailVerified) fail('Email của bạn đã được xác nhận rồi.');
      if (u.lastVerifyMailAt && Date.now() - u.lastVerifyMailAt < 60_000) fail('Vui lòng đợi 1 phút trước khi gửi lại.');
      u.lastVerifyMailAt = Date.now();
      return { id: u.id, email: u.email, name: u.name };
    });
    try {
      await sendWelcomeEmail(u.email, u.name, u.id, RULES.welcomePoints);
    } catch (e) {
      console.error('[mail] resend failed', e);
      fail('Không gửi được email, vui lòng thử lại sau.');
    }
    return { ok: true };
  });
}

/* ---------------- SURVEYS ---------------- */

const list = (f: FormData, k: string) => f.getAll(k).map(String).map((s) => s.trim()).filter(Boolean);
const csv = (f: FormData, k: string) => str(f, k, 400).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10);

export async function createSurvey(_: unknown, f: FormData): Promise<Result<{ id: string }>> {
  const sid = await sessionUserId();
  return guard(async () => {
    const title = str(f, 'title', 140);
    const description = str(f, 'description', 1200);
    const field = str(f, 'field', 40) || 'Khác';
    const url = str(f, 'url', 500);
    const trackingEntryId = str(f, 'trackingEntryId', 40).replace(/^entry\./, '').replace(/\D/g, '');
    const estMinutes = Math.round(Number(f.get('estMinutes')));
    const target = Math.round(Number(f.get('target')));
    const completionCode = str(f, 'completionCode', 40);
    const deadlineStr = str(f, 'deadline', 20);
    const checkQ = str(f, 'checkQuestion', 200);
    const checkOpts = [0, 1, 2, 3].map((i) => str(f, `checkOpt${i}`, 100)).filter(Boolean);
    const checkAns = Number(f.get('checkAnswer') ?? 0);

    if (title.length < 8) fail('Tiêu đề cần ít nhất 8 ký tự.');
    if (description.length < 30) fail('Mô tả cần ít nhất 30 ký tự (mục đích nghiên cứu, đối tượng…).');
    if (!validFormUrl(url)) fail('Chỉ chấp nhận link Google Forms hoặc Microsoft Forms (https).');
    if (trackingEntryId && !url.includes('docs.google.com')) fail('Mã theo dõi tự điền chỉ dùng được với link docs.google.com/forms đầy đủ (không phải forms.gle).');
    if (!(estMinutes >= 2 && estMinutes <= 30)) fail('Thời gian ước tính từ 2 đến 30 phút.');
    if (!(target >= 10 && target <= 1000)) fail('Số phiếu mục tiêu từ 10 đến 1000.');
    if (completionCode.length < 4) fail('Mã hoàn thành cần ít nhất 4 ký tự.');
    if (checkQ && (checkOpts.length < 2 || checkAns < 0 || checkAns >= checkOpts.length)) fail('Câu hỏi kiểm tra cần ít nhất 2 đáp án và chọn đáp án đúng.');
    if (f.get('ethics') !== 'on') fail('Bạn cần cam kết đạo đức nghiên cứu.');
    const deadline = deadlineStr ? new Date(deadlineStr + 'T23:59:59+07:00').getTime() : undefined;
    if (deadline && deadline < Date.now()) fail('Hạn chót phải ở tương lai.');

    const id = await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const prem = isPremium(u);
      const active = Object.values(db.surveys).filter((s) => s.ownerId === u.id && (s.status === 'active' || s.status === 'paused')).length;
      const cap = prem ? RULES.maxActiveSurveysPremium : RULES.maxActiveSurveys;
      if (active >= cap) fail(`Bạn đang có ${active} khảo sát hoạt động (tối đa ${cap}${prem ? '' : ', nâng cấp Premium để mở thêm'}).`);
      const reward = Math.max(2, estMinutes);
      if (u.points < reward) fail(`Bạn cần ít nhất ${reward} điểm để đăng (mỗi phiếu trả ${reward} điểm). Hãy điền vài khảo sát để tích điểm trước nhé!`);
      const schools = csv(f, 'schools');
      const majors = csv(f, 'majors');
      if ((schools.length || majors.length) && !prem) fail('Lọc theo trường/ngành là tính năng Premium.');
      const s: Survey = {
        id: uid('s'), ownerId: u.id, title, description, field, url, trackingEntryId: trackingEntryId || undefined,
        estMinutes, minSeconds: Math.max(45, Math.round(estMinutes * 60 * 0.35)), reward, target, completionCode,
        check: checkQ ? { question: checkQ, options: checkOpts, answer: checkAns } : undefined,
        filters: {
          schools, majors,
          years: list(f, 'years'),
          genders: list(f, 'genders') as Gender[],
          regions: list(f, 'regions') as Region[],
          minReputation: Math.min(90, Math.max(0, Number(f.get('minReputation') ?? 30))),
        },
        status: 'active', createdAt: Date.now(), deadline, reports: [],
      };
      db.surveys[s.id] = s;
      notify(db, u.id, `Đã đăng “${title}”. Mỗi phiếu hợp lệ trả ${reward} điểm từ ví của bạn.`, 'good', `/quan-ly/${s.id}`);
      return s.id;
    });
    revalidatePath('/khao-sat');
    return { ok: true, id };
  });
}

export async function setSurveyStatus(surveyId: string, status: 'active' | 'paused' | 'closed'): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const s = db.surveys[surveyId];
      if (!s || (s.ownerId !== u.id && u.role !== 'admin')) fail('Không tìm thấy khảo sát.');
      if (s.status === 'hidden') fail('Khảo sát đang bị ẩn do bị báo cáo, chờ admin xem xét.');
      if (s.status === 'closed' && status === 'active') {
        const c = surveyCounts(db, s.id);
        if (c.approved >= s.target) fail('Khảo sát đã đủ phiếu. Hãy tăng mục tiêu nếu cần thêm.');
      }
      s.status = status;
    });
    return { ok: true };
  });
  revalidatePath(`/quan-ly/${surveyId}`);
  return r;
}

export async function raiseTarget(surveyId: string, add: number): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const s = db.surveys[surveyId];
      if (!s || s.ownerId !== u.id) fail('Không tìm thấy khảo sát.');
      const n = Math.round(add);
      if (!(n >= 5 && n <= 500) || s.target + n > 1000) fail('Mỗi lần thêm 5–500 phiếu, tổng tối đa 1000.');
      s.target += n;
      if (s.status === 'closed' && (!s.deadline || s.deadline > Date.now())) s.status = 'active';
    });
    return { ok: true };
  });
  revalidatePath(`/quan-ly/${surveyId}`);
  return r;
}

export async function boostSurvey(surveyId: string): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const s = db.surveys[surveyId];
      if (!s || s.ownerId !== u.id) fail('Không tìm thấy khảo sát.');
      if (s.status !== 'active') fail('Chỉ đẩy được khảo sát đang hoạt động.');
      const cost = isPremium(u) ? 0 : 20;
      if (u.points - cost < s.reward) fail(`Cần ${cost} điểm để đẩy tin và vẫn còn đủ điểm trả cho phiếu tiếp theo.`);
      if (cost) tx(db, u.id, -cost, 'boost', `Đẩy tin 24h: ${s.title}`);
      s.boostedUntil = Date.now() + 86400000;
    });
    return { ok: true };
  });
  revalidatePath(`/quan-ly/${surveyId}`);
  revalidatePath('/khao-sat');
  return r;
}

export async function reportSurvey(surveyId: string, reason: string): Promise<Result> {
  const sid = await sessionUserId();
  return guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const s = db.surveys[surveyId];
      if (!s) fail('Không tìm thấy khảo sát.');
      if (s.ownerId === u.id) fail('Không thể báo cáo khảo sát của chính bạn.');
      if (s.reports.some((r) => r.userId === u.id)) fail('Bạn đã báo cáo khảo sát này rồi.');
      s.reports.push({ userId: u.id, reason: reason.slice(0, 200), at: Date.now() });
      if (s.reports.length >= RULES.reportsToHide && s.status !== 'hidden') {
        s.status = 'hidden';
        s.hiddenReason = `Bị ${s.reports.length} người báo cáo`;
        notify(db, s.ownerId, `Khảo sát “${s.title}” tạm ẩn vì bị nhiều người báo cáo. Admin sẽ xem xét.`, 'warn', `/quan-ly/${s.id}`);
        for (const a of Object.values(db.users).filter((x) => x.role === 'admin'))
          notify(db, a.id, `🚩 Khảo sát “${s.title}” bị ẩn tự động do báo cáo.`, 'warn', '/admin');
      }
    });
    return { ok: true };
  });
}

/* ---------------- RESPONDING ---------------- */

export async function startResponse(surveyId: string): Promise<Result<{ responseId: string; token: string; link: string; startedAt: number }>> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    const out = await mutate((db) => {
      const u = me(db, sid);
      const s = db.surveys[surveyId];
      if (!s || s.status !== 'active') fail('Khảo sát không còn nhận phiếu.');
      if (s.ownerId === u.id) fail('Bạn không thể tự điền khảo sát của mình.');
      const owner = db.users[s.ownerId];
      if (!owner || owner.banned) fail('Khảo sát không còn khả dụng.');
      if (sharesDevice(u, owner)) fail('Tài khoản của bạn và chủ form dùng chung thiết bị, nên không được điền chéo (chống tự tạo phiếu ảo).');
      const existing = Object.values(db.responses).find((r) => r.surveyId === s.id && r.userId === u.id && r.status !== 'expired');
      if (existing?.status === 'started') return { responseId: existing.id, token: existing.token, link: buildFormLink(s, existing.token), startedAt: existing.startedAt };
      if (existing) fail('Mỗi người chỉ được điền một khảo sát một lần.');
      const prior = Object.values(db.responses).filter((r) => r.surveyId === s.id && r.userId === u.id && r.status === 'expired');
      if (prior.some((r) => r.codeAttempts > 0) || prior.length >= 2) fail('Bạn đã huỷ / bỏ dở khảo sát này trước đó nên không thể làm lại.');
      if (!matches(s, u)) fail('Bạn không thuộc đối tượng khảo sát này.');
      if (todayCount(db, u.id) >= RULES.dailyCap) fail(`Bạn đã đạt giới hạn ${RULES.dailyCap} phiếu/ngày. Nghỉ ngơi và quay lại vào ngày mai nhé!`);
      const c = surveyCounts(db, s.id);
      if (c.approved + c.pending + c.started >= s.target) fail('Khảo sát đã đủ người đang điền. Hãy thử lại sau.');
      if (owner.points < s.reward) {
        s.status = 'paused';
        notify(db, owner.id, `Khảo sát “${s.title}” tạm dừng vì ví không đủ ${s.reward} điểm. Hãy điền thêm khảo sát hoặc mua điểm.`, 'warn', '/nang-cap');
        fail('Chủ khảo sát tạm hết điểm thưởng. Hãy chọn khảo sát khác nhé.');
      }
      // ký quỹ: trừ điểm của chủ form ngay khi có người bắt đầu, hoàn lại nếu phiếu bị loại / hết hạn
      tx(db, owner.id, -s.reward, 'escrow', `Ký quỹ cho 1 phiếu: ${s.title}`);
      const token = token6();
      const resp = {
        id: uid('r'), surveyId: s.id, userId: u.id, ownerId: owner.id, token, reward: s.reward,
        startedAt: Date.now(), codeAttempts: 0, status: 'started' as const,
      };
      db.responses[resp.id] = resp;
      return { responseId: resp.id, token, link: buildFormLink(s, token), startedAt: resp.startedAt };
    });
    return { ok: true, ...out };
  });
  revalidatePath(`/khao-sat/${surveyId}`);
  return r;
}

export async function cancelResponse(responseId: string): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const r = db.responses[responseId];
      if (!r || r.userId !== u.id || r.status !== 'started') fail('Không tìm thấy phiên.');
      r.status = 'expired';
      tx(db, r.ownerId, r.reward, 'refund', 'Hoàn ký quỹ: người điền huỷ phiên');
    });
    return { ok: true };
  });
  revalidatePath('/khao-sat');
  return r;
}

export async function submitResponse(responseId: string, code: string, checkAnswer: number | null): Promise<Result<{ status: string; message: string }>> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    const out = await mutate((db) => {
      const u = me(db, sid);
      const r = db.responses[responseId];
      if (!r || r.userId !== u.id) fail('Không tìm thấy phiên.');
      if (r.status !== 'started') fail('Phiên này đã được nộp hoặc hết hạn.');
      const s = db.surveys[r.surveyId];
      const seconds = Math.round((Date.now() - r.startedAt) / 1000);
      // 1) Thời gian tối thiểu
      if (seconds < s.minSeconds) {
        r.submittedAt = Date.now();
        r.seconds = seconds;
        rejectResponse(db, r, `Điền quá nhanh (${seconds}s < tối thiểu ${s.minSeconds}s)`, true);
        return { status: 'auto_rejected', message: `Bạn hoàn thành trong ${seconds} giây, nhanh hơn mức tối thiểu ${s.minSeconds} giây để đọc kỹ câu hỏi. Phiếu không được tính điểm và bạn nhận 1 cảnh cáo.` };
      }
      // 2) Mã hoàn thành
      const norm = (x: string) => x.trim().toUpperCase().replace(/\s+/g, '');
      if (norm(code) !== norm(s.completionCode)) {
        r.codeAttempts++;
        if (r.codeAttempts >= RULES.maxCodeAttempts) {
          r.submittedAt = Date.now();
          r.seconds = seconds;
          rejectResponse(db, r, `Nhập sai mã hoàn thành ${RULES.maxCodeAttempts} lần`, true);
          return { status: 'auto_rejected', message: 'Bạn đã nhập sai mã hoàn thành 3 lần. Phiếu bị loại và bạn nhận 1 cảnh cáo.' };
        }
        return { status: 'retry', message: `Mã hoàn thành không đúng. Còn ${RULES.maxCodeAttempts - r.codeAttempts} lần thử. Mã nằm ở trang cuối của form sau khi bạn bấm Gửi.` };
      }
      // 3) Câu hỏi kiểm tra nội dung
      if (s.check && checkAnswer !== s.check.answer) {
        r.submittedAt = Date.now();
        r.seconds = seconds;
        rejectResponse(db, r, 'Sai câu hỏi kiểm tra sự chú ý', true);
        return { status: 'auto_rejected', message: 'Bạn trả lời sai câu hỏi kiểm tra sự chú ý. Phiếu bị loại và bạn nhận 1 cảnh cáo.' };
      }
      r.status = 'pending';
      r.submittedAt = Date.now();
      r.seconds = seconds;
      notify(db, s.ownerId, `📝 Có phiếu mới (${r.token}) cho “${s.title}” cần duyệt.`, 'info', `/quan-ly/${s.id}`);
      return { status: 'pending', message: `Đã ghi nhận! ${r.reward} điểm đang chờ chủ form duyệt (tối đa 72 giờ, quá hạn sẽ tự động cộng).` };
    });
    return { ok: true, ...out };
  });
  revalidatePath('/khao-sat');
  return r;
}

/* ---------------- REVIEW (OWNER) ---------------- */

export async function reviewResponses(ids: string[], decision: 'approve' | 'reject', reason?: string): Promise<Result<{ count: number }>> {
  const sid = await sessionUserId();
  let surveyId = '';
  const r = await guard(async () => {
    if (decision === 'reject' && (!reason || reason.trim().length < 5)) fail('Cần ghi lý do khi loại phiếu (người điền sẽ thấy lý do này).');
    const count = await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      let n = 0;
      for (const id of ids.slice(0, 500)) {
        const r = db.responses[id];
        if (!r || (r.ownerId !== u.id && u.role !== 'admin') || r.status !== 'pending') continue;
        surveyId = r.surveyId;
        if (decision === 'approve') approveResponse(db, r);
        else rejectResponse(db, r, reason!.trim().slice(0, 200), false);
        n++;
      }
      if (!n) fail('Không có phiếu nào ở trạng thái chờ duyệt.');
      return n;
    });
    return { ok: true, count };
  });
  if (surveyId) revalidatePath(`/quan-ly/${surveyId}`);
  return r;
}

/* ---------------- DISPUTE ---------------- */

export async function openDispute(responseId: string, text: string): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    if (text.trim().length < 20) fail('Hãy giải thích ít nhất 20 ký tự.');
    await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      const r = db.responses[responseId];
      if (!r || r.userId !== u.id) fail('Không tìm thấy phiếu.');
      if (r.status !== 'rejected') fail('Chỉ khiếu nại được phiếu bị chủ form loại thủ công.');
      if (r.dispute) fail('Phiếu này đã được khiếu nại.');
      if (Date.now() - (r.reviewedAt ?? 0) > RULES.disputeWindowMs) fail('Đã quá 7 ngày kể từ khi bị loại.');
      r.dispute = { text: text.trim().slice(0, 800), at: Date.now(), status: 'open' };
      for (const a of Object.values(db.users).filter((x) => x.role === 'admin'))
        notify(db, a.id, `⚖️ Khiếu nại mới từ ${u.name} cho phiếu ${r.token}.`, 'info', '/admin');
      notify(db, r.ownerId, `Người điền phiếu ${r.token} đã khiếu nại quyết định loại phiếu. Admin sẽ xem xét.`, 'warn', `/quan-ly/${r.surveyId}`);
    });
    return { ok: true };
  });
  revalidatePath('/ho-so');
  return r;
}

export async function resolveDispute(responseId: string, decision: 'upheld' | 'overturned', note: string): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      admin(db, sid);
      const r = db.responses[responseId];
      if (!r?.dispute || r.dispute.status !== 'open') fail('Khiếu nại không tồn tại hoặc đã xử lý.');
      r.dispute.status = decision;
      r.dispute.resolvedAt = Date.now();
      r.dispute.adminNote = note.slice(0, 300);
      const u = db.users[r.userId];
      const owner = db.users[r.ownerId];
      const s = db.surveys[r.surveyId];
      if (decision === 'overturned') {
        // trả lại công bằng: thu lại điểm đã hoàn cho chủ form, cộng cho người điền, gỡ cảnh cáo, phạt uy tín chủ form
        r.status = 'approved';
        tx(db, r.ownerId, -r.reward, 'dispute', `Khiếu nại thành công: thu lại điểm phiếu ${r.token}`);
        tx(db, r.userId, r.reward, 'dispute', `Khiếu nại thành công: ${s?.title ?? ''}`);
        if (u) {
          const st = u.strikes.find((x) => x.responseId === r.id && !x.revoked);
          if (st) st.revoked = true;
          addRep(u, -RULES.rep.reject + RULES.rep.approve);
          u.rejectedCount = Math.max(0, u.rejectedCount - 1);
          u.approvedCount++;
          notify(db, u.id, `⚖️ Khiếu nại thành công! +${r.reward} điểm, cảnh cáo đã được gỡ.`, 'good', '/ho-so');
        }
        if (owner) {
          addRep(owner, RULES.rep.disputeOverturnOwner);
          notify(db, owner.id, `⚖️ Admin đã đảo quyết định loại phiếu ${r.token}. Uy tín của bạn bị trừ ${-RULES.rep.disputeOverturnOwner}.`, 'bad', `/quan-ly/${r.surveyId}`);
        }
      } else if (u) {
        notify(db, u.id, `⚖️ Khiếu nại phiếu ${r.token} không được chấp nhận. ${note}`, 'info', '/ho-so');
      }
    });
    return { ok: true };
  });
  revalidatePath('/admin');
  return r;
}

/* ---------------- NOTIFICATIONS ---------------- */

export async function markNotifsRead(): Promise<Result> {
  const sid = await sessionUserId();
  return guard(async () => {
    await mutate((db) => {
      if (!sid) return;
      for (const n of db.notifs) if (n.userId === sid && !n.read) n.read = true;
    });
    return { ok: true };
  });
}

/* ---------------- PURCHASES ---------------- */


export async function requestPurchase(pack: keyof typeof PACKS): Promise<Result<{ ref: string }>> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    const p = PACKS[pack];
    if (!p) fail('Gói không tồn tại.');
    const ref = await mutate((db) => {
      const u = me(db, sid, { allowLocked: true });
      if (Object.values(db.purchases).some((x) => x.userId === u.id && x.status === 'pending')) fail('Bạn đang có một yêu cầu chờ xác nhận.');
      const ref = 'SS' + Math.random().toString(36).slice(2, 8).toUpperCase();
      const id = uid('p');
      db.purchases[id] = { id, userId: u.id, pack: p.name, points: p.points, premiumDays: p.premiumDays, price: p.price, status: 'pending', at: Date.now(), ref };
      for (const a of Object.values(db.users).filter((x) => x.role === 'admin'))
        notify(db, a.id, `💳 ${u.name} yêu cầu mua “${p.name}” (${ref}).`, 'info', '/admin');
      return ref;
    });
    return { ok: true, ref };
  });
  revalidatePath('/nang-cap');
  return r;
}

/* ---------------- ADMIN ---------------- */

/** Nhận quyền admin bằng mã bí mật ADMIN_KEY (đặt trong biến môi trường Vercel). */
export async function claimAdmin(_: unknown, f: FormData): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    const key = String(f.get('key') ?? '');
    const real = process.env.ADMIN_KEY ?? '';
    const crypto = await import('crypto');
    const ok = real.length >= 12 && key.length === real.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(real));
    await new Promise((res) => setTimeout(res, 600));
    if (!ok) fail('Mã quản trị không đúng.');
    await mutate((db) => { const u = me(db, sid, { allowLocked: true }); u.role = 'admin'; });
    return { ok: true };
  });
  revalidatePath('/admin');
  return r;
}

export async function adminPurchase(id: string, decision: 'approved' | 'rejected'): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      admin(db, sid);
      const p = db.purchases[id];
      if (!p || p.status !== 'pending') fail('Yêu cầu không hợp lệ.');
      p.status = decision;
      const u = db.users[p.userId];
      if (decision === 'approved' && u) {
        tx(db, u.id, p.points, 'purchase', p.pack);
        if (p.premiumDays) u.premiumUntil = Math.max(Date.now(), u.premiumUntil ?? 0) + p.premiumDays * 86400000;
        notify(db, u.id, `💜 “${p.pack}” đã kích hoạt: +${p.points} điểm${p.premiumDays ? `, Premium ${p.premiumDays} ngày` : ''}.`, 'good', '/nang-cap');
      } else if (u) notify(db, u.id, `Yêu cầu “${p.pack}” (${p.ref}) không được xác nhận.`, 'warn', '/nang-cap');
    });
    return { ok: true };
  });
  revalidatePath('/admin');
  return r;
}

export async function adminUser(userId: string, action: 'ban' | 'unban' | 'unlock' | 'lock' | 'points' | 'premium' | 'makeAdmin', value?: number, note?: string): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      const a = admin(db, sid);
      const u = db.users[userId];
      if (!u) fail('Không tìm thấy người dùng.');
      if (u.id === a.id && (action === 'ban' || action === 'lock')) fail('Không thể tự khoá chính mình.');
      switch (action) {
        case 'ban': u.banned = true; u.banReason = note || 'Vi phạm quy định cộng đồng'; break;
        case 'unban': u.banned = false; u.banReason = undefined; break;
        case 'unlock': u.lockedUntil = undefined; notify(db, u.id, 'Tài khoản đã được mở khoá nhận điểm.', 'good'); break;
        case 'lock': lockUser(db, u, (value || 3) * 86400000, note || 'Admin khoá'); break;
        case 'points': {
          const n = Math.round(value ?? 0);
          if (!n) fail('Nhập số điểm.');
          tx(db, u.id, n, 'admin', note || 'Admin điều chỉnh');
          notify(db, u.id, `${n > 0 ? '+' : ''}${n} điểm từ admin${note ? ': ' + note : ''}.`, n > 0 ? 'good' : 'warn');
          break;
        }
        case 'premium': u.premiumUntil = Math.max(Date.now(), u.premiumUntil ?? 0) + (value || 30) * 86400000; break;
        case 'makeAdmin': u.role = u.role === 'admin' ? 'user' : 'admin'; break;
      }
    });
    return { ok: true };
  });
  revalidatePath('/admin');
  return r;
}

export async function adminSurvey(surveyId: string, action: 'hide' | 'restore' | 'delete'): Promise<Result> {
  const sid = await sessionUserId();
  const r = await guard(async () => {
    await mutate((db) => {
      admin(db, sid);
      const s = db.surveys[surveyId];
      if (!s) fail('Không tìm thấy khảo sát.');
      if (action === 'hide') { s.status = 'hidden'; s.hiddenReason = 'Admin ẩn'; }
      if (action === 'restore') { s.status = 'paused'; s.reports = []; s.hiddenReason = undefined; notify(db, s.ownerId, `Khảo sát “${s.title}” đã được khôi phục. Bạn có thể mở lại.`, 'good', `/quan-ly/${s.id}`); }
      if (action === 'delete') {
        // hoàn ký quỹ cho các phiên đang dở
        for (const r of Object.values(db.responses)) if (r.surveyId === s.id && r.status === 'started') { r.status = 'expired'; tx(db, r.ownerId, r.reward, 'refund', 'Hoàn ký quỹ: khảo sát bị xoá'); }
        s.status = 'closed'; s.hiddenReason = 'Đã bị admin gỡ';
        notify(db, s.ownerId, `Khảo sát “${s.title}” đã bị admin gỡ do vi phạm quy định.`, 'bad');
      }
    });
    return { ok: true };
  });
  revalidatePath('/admin');
  return r;
}

