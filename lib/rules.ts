import type { DB, Survey, User, SurveyResponse, Notif, Tx } from './types';

export const RULES = {
  welcomePoints: 15,
  sessionTimeoutMs: 3 * 60 * 60 * 1000, // phiên làm form hết hạn sau 3 giờ
  reviewWindowMs: 72 * 60 * 60 * 1000, // chủ form có 72h để duyệt, quá hạn tự duyệt
  disputeWindowMs: 7 * 24 * 60 * 60 * 1000,
  dailyCap: 20, // tối đa 20 phiếu / ngày / người
  maxCodeAttempts: 3,
  maxActiveSurveys: 3,
  maxActiveSurveysPremium: 10,
  signupPerIpPerDay: 60, // WiFi trường dùng chung 1 IP nên để rộng; chặn chính bằng thiết bị
  accountsPerDevice: 2,
  reportsToHide: 3,
  rep: {
    start: 80,
    approve: +1,
    autoReject: -5,
    reject: -10,
    disputeOverturnOwner: -10,
    max: 100,
    lockBelow: 30,
  },
  strikesToLock: 3,
  strikeWindowMs: 30 * 24 * 60 * 60 * 1000,
  lockMs: 3 * 24 * 60 * 60 * 1000,
  lockMsLowRep: 7 * 24 * 60 * 60 * 1000,
  locksToBan: 3,
  ownerFlagRejectRate: 0.4,
  ownerFlagMinReviewed: 10,
  allowedHosts: ['docs.google.com', 'forms.gle', 'forms.office.com', 'forms.microsoft.com'],
};

export const REJECT_REASONS = [
  'Trả lời bừa / chọn một đáp án cho mọi câu',
  'Sai câu hỏi kiểm tra sự chú ý',
  'Không tìm thấy mã theo dõi trong dữ liệu form',
  'Câu trả lời mâu thuẫn, không hợp lệ',
  'Không đúng đối tượng khảo sát',
  'Phiếu trùng lặp',
];

export const FIELDS = ['Kinh tế', 'Marketing', 'Tâm lý học', 'Giáo dục', 'Công nghệ', 'Sức khỏe', 'Xã hội học', 'Môi trường', 'Tài chính', 'Khác'];
export const YEARS = [
  { v: '1', l: 'Năm 1' },
  { v: '2', l: 'Năm 2' },
  { v: '3', l: 'Năm 3' },
  { v: '4', l: 'Năm 4' },
  { v: '5', l: 'Năm 5+' },
  { v: 'sau-dh', l: 'Sau đại học / Đã đi làm' },
];
export const GENDERS = [
  { v: 'nam', l: 'Nam' },
  { v: 'nu', l: 'Nữ' },
  { v: 'khac', l: 'Khác' },
] as const;
export const REGIONS = [
  { v: 'bac', l: 'Miền Bắc' },
  { v: 'trung', l: 'Miền Trung' },
  { v: 'nam', l: 'Miền Nam' },
] as const;

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export function token6() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
  return 'SS-' + s;
}

export function isPremium(u: User) {
  return !!u.premiumUntil && u.premiumUntil > Date.now();
}
export function isLocked(u: User) {
  return !!u.lockedUntil && u.lockedUntil > Date.now();
}

export function tier(rep: number) {
  if (rep >= 95) return { name: 'Kim cương', color: 'from-cyan-400 to-brand-500', emoji: '💎' };
  if (rep >= 85) return { name: 'Uy tín cao', color: 'from-brand-500 to-pink-500', emoji: '🌟' };
  if (rep >= 60) return { name: 'Tin cậy', color: 'from-emerald-400 to-teal-500', emoji: '✅' };
  if (rep >= 30) return { name: 'Cảnh báo', color: 'from-amber-400 to-orange-500', emoji: '⚠️' };
  return { name: 'Bị hạn chế', color: 'from-rose-500 to-red-600', emoji: '⛔' };
}

export function notify(db: DB, userId: string, text: string, tone: Notif['tone'] = 'info', href?: string) {
  db.notifs.push({ id: uid('n'), userId, text, tone, href, at: Date.now(), read: false });
  if (db.notifs.length > 5000) db.notifs.splice(0, db.notifs.length - 5000);
}

export function tx(db: DB, userId: string, amount: number, kind: Tx['kind'], note: string) {
  const u = db.users[userId];
  if (!u) return;
  u.points += amount;
  db.txs.push({ id: uid('t'), userId, amount, kind, note, at: Date.now() });
}

export function addRep(u: User, delta: number) {
  u.reputation = Math.max(0, Math.min(RULES.rep.max, u.reputation + delta));
}

/** Gắn một "gậy" (strike); đủ số gậy trong 30 ngày -> khoá nhận điểm. */
export function addStrike(db: DB, u: User, reason: string, responseId?: string) {
  u.strikes.push({ at: Date.now(), reason, responseId });
  const recent = u.strikes.filter((s) => !s.revoked && Date.now() - s.at < RULES.strikeWindowMs).length;
  if (recent >= RULES.strikesToLock && !isLocked(u)) {
    lockUser(db, u, RULES.lockMs, `Nhận ${recent} cảnh cáo trong 30 ngày`);
  } else if (recent === RULES.strikesToLock - 1) {
    notify(db, u.id, `⚠️ Cảnh cáo lần ${recent}: thêm 1 lần nữa tài khoản sẽ bị khoá nhận điểm ${RULES.lockMs / 86400000} ngày.`, 'warn', '/ho-so');
  } else {
    notify(db, u.id, `Bạn nhận 1 cảnh cáo: ${reason}`, 'warn', '/ho-so');
  }
  checkRepLock(db, u);
}

export function lockUser(db: DB, u: User, ms: number, why: string) {
  u.lockedUntil = Date.now() + ms;
  u.lockCount = (u.lockCount || 0) + 1;
  notify(db, u.id, `⛔ Tài khoản bị khoá nhận điểm ${Math.round(ms / 86400000)} ngày. Lý do: ${why}.`, 'bad', '/quy-dinh');
  if (u.lockCount >= RULES.locksToBan) {
    u.banned = true;
    u.banReason = `Bị khoá ${u.lockCount} lần do gian lận lặp lại`;
    notify(db, u.id, 'Tài khoản đã bị đình chỉ. Bạn có thể liên hệ admin để khiếu nại.', 'bad');
  }
}

export function checkRepLock(db: DB, u: User) {
  if (u.reputation < RULES.rep.lockBelow && !isLocked(u)) {
    lockUser(db, u, RULES.lockMsLowRep, `điểm uy tín dưới ${RULES.rep.lockBelow}`);
    u.reputation = RULES.rep.lockBelow; // sau khi chịu phạt được quay lại ngưỡng cảnh báo
  }
}

export function approveResponse(db: DB, r: SurveyResponse, auto = false) {
  const u = db.users[r.userId];
  const s = db.surveys[r.surveyId];
  r.status = 'approved';
  r.reviewedAt = Date.now();
  r.autoApproved = auto;
  if (u) {
    tx(db, u.id, r.reward, 'earn', `Phiếu hợp lệ: ${s?.title ?? ''}`);
    addRep(u, RULES.rep.approve);
    u.approvedCount++;
    notify(db, u.id, `🎉 +${r.reward} điểm: phiếu “${s?.title ?? ''}” đã được duyệt${auto ? ' (tự động sau 72h)' : ''}.`, 'good', '/ho-so');
  }
  if (s) checkTarget(db, s);
}

export function rejectResponse(db: DB, r: SurveyResponse, reason: string, auto: boolean) {
  const u = db.users[r.userId];
  const s = db.surveys[r.surveyId];
  r.status = auto ? 'auto_rejected' : 'rejected';
  r.reviewedAt = Date.now();
  if (auto) r.autoReason = reason;
  else r.rejectReason = reason;
  tx(db, r.ownerId, r.reward, 'refund', `Hoàn điểm phiếu bị loại: ${s?.title ?? ''}`);
  if (u) {
    u.rejectedCount++;
    addRep(u, auto ? RULES.rep.autoReject : RULES.rep.reject);
    addStrike(db, u, `${auto ? 'Hệ thống' : 'Chủ form'} loại phiếu “${s?.title ?? ''}”: ${reason}`, r.id);
  }
}

export function checkTarget(db: DB, s: Survey) {
  const approved = Object.values(db.responses).filter((r) => r.surveyId === s.id && r.status === 'approved').length;
  if (approved >= s.target && s.status === 'active') {
    s.status = 'closed';
    s.reachedTargetAt = Date.now();
    notify(db, s.ownerId, `🏁 Khảo sát “${s.title}” đã đủ ${s.target} phiếu hợp lệ!`, 'good', `/quan-ly/${s.id}`);
  }
}

/** Lazy maintenance, run before each write. */
export function sweep(db: DB) {
  const now = Date.now();
  for (const r of Object.values(db.responses)) {
    if (r.status === 'started' && now - r.startedAt > RULES.sessionTimeoutMs) {
      r.status = 'expired';
      const s = db.surveys[r.surveyId];
      tx(db, r.ownerId, r.reward, 'refund', `Hoàn điểm phiên hết hạn: ${s?.title ?? ''}`);
    } else if (r.status === 'pending' && r.submittedAt && now - r.submittedAt > RULES.reviewWindowMs) {
      approveResponse(db, r, true);
    }
  }
  for (const s of Object.values(db.surveys)) {
    if (s.status === 'active' && s.deadline && s.deadline < now) {
      s.status = 'closed';
      notify(db, s.ownerId, `Khảo sát “${s.title}” đã hết hạn nhận phiếu.`, 'info', `/quan-ly/${s.id}`);
    }
  }
  db.lastSweep = now;
}

export function surveyCounts(db: DB, surveyId: string) {
  let approved = 0, pending = 0, started = 0, rejected = 0, auto = 0;
  for (const r of Object.values(db.responses)) {
    if (r.surveyId !== surveyId) continue;
    if (r.status === 'approved') approved++;
    else if (r.status === 'pending') pending++;
    else if (r.status === 'started') started++;
    else if (r.status === 'rejected') rejected++;
    else if (r.status === 'auto_rejected') auto++;
  }
  return { approved, pending, started, rejected, auto };
}

/** Uy tín của chủ form: tỉ lệ duyệt phiếu đã review thủ công (công khai cho người điền). */
export function ownerStats(db: DB, ownerId: string) {
  let reviewed = 0, rejected = 0, overturned = 0;
  for (const r of Object.values(db.responses)) {
    if (r.ownerId !== ownerId) continue;
    if (r.status === 'approved' && !r.autoApproved) reviewed++;
    if (r.status === 'rejected') { reviewed++; rejected++; }
    if (r.dispute?.status === 'overturned') overturned++;
  }
  const rate = reviewed ? 1 - rejected / reviewed : 1;
  const flagged = reviewed >= RULES.ownerFlagMinReviewed && rejected / reviewed > RULES.ownerFlagRejectRate;
  return { reviewed, rejected, overturned, approveRate: rate, flagged };
}

export function matches(s: Survey, u: User) {
  const f = s.filters;
  if (f.genders.length && !f.genders.includes(u.gender)) return false;
  if (f.regions.length && !f.regions.includes(u.region)) return false;
  if (f.years.length && !f.years.includes(u.year)) return false;
  const norm = (x: string) => x.trim().toLowerCase();
  if (f.schools.length && !f.schools.some((x) => norm(u.school).includes(norm(x)))) return false;
  if (f.majors.length && !f.majors.some((x) => norm(u.major).includes(norm(x)))) return false;
  if (u.reputation < f.minReputation) return false;
  return true;
}

export function todayCount(db: DB, userId: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Object.values(db.responses).filter((r) => r.userId === userId && r.startedAt >= start.getTime() && r.status !== 'expired').length;
}

/** Hai tài khoản dùng chung thiết bị => không được điền form của nhau (chống tự farm). */
export function sharesDevice(a: User, b: User) {
  return a.deviceIds.some((d) => b.deviceIds.includes(d));
}

export function publicStats(db: DB) {
  const users = Object.values(db.users);
  const resp = Object.values(db.responses);
  const approved = resp.filter((r) => r.status === 'approved');
  const blocked = resp.filter((r) => r.status === 'rejected' || r.status === 'auto_rejected');
  const surveys = Object.values(db.surveys);
  // thời gian trung bình (giờ) để nhận 100 phiếu hợp lệ (hoặc đủ mục tiêu)
  const durations: number[] = [];
  for (const s of surveys) {
    const ap = approved.filter((r) => r.surveyId === s.id).sort((a, b) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0));
    const n = Math.min(100, s.target);
    if (ap.length >= n && n > 0) durations.push(((ap[n - 1].submittedAt ?? 0) - s.createdAt) / 3600000);
  }
  const avgFill = approved.length ? approved.reduce((a, r) => a + (r.seconds ?? 0), 0) / approved.length : 0;
  const days: { d: string; n: number; b: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const s0 = d.getTime(), s1 = s0 + 86400000;
    days.push({
      d: `${d.getDate()}/${d.getMonth() + 1}`,
      n: approved.filter((r) => (r.submittedAt ?? 0) >= s0 && (r.submittedAt ?? 0) < s1).length,
      b: blocked.filter((r) => (r.reviewedAt ?? 0) >= s0 && (r.reviewedAt ?? 0) < s1).length,
    });
  }
  const autoReasons: Record<string, number> = {};
  for (const r of blocked) {
    const k = r.status === 'auto_rejected' ? (r.autoReason ?? 'Khác').split(' (')[0] : 'Chủ form loại: ' + (r.rejectReason ?? 'Khác');
    autoReasons[k] = (autoReasons[k] ?? 0) + 1;
  }
  return {
    users: users.length,
    surveys: surveys.length,
    activeSurveys: surveys.filter((s) => s.status === 'active').length,
    approved: approved.length,
    submitted: resp.filter((r) => r.status !== 'started' && r.status !== 'expired').length,
    blocked: blocked.length,
    autoBlocked: blocked.filter((r) => r.status === 'auto_rejected').length,
    hoursTo100: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
    completedSurveys: durations.length,
    avgFillMinutes: avgFill / 60,
    days,
    reasons: Object.entries(autoReasons).sort((a, b) => b[1] - a[1]),
  };
}

export function validFormUrl(url: string) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    if (!RULES.allowedHosts.includes(u.hostname)) return false;
    if (u.hostname === 'docs.google.com' && !u.pathname.startsWith('/forms/')) return false;
    return true;
  } catch {
    return false;
  }
}

/** Link điền form có gắn sẵn mã theo dõi (Google Forms prefill: ?entry.XXXX=MÃ). */
export function buildFormLink(s: Survey, token: string) {
  if (!s.trackingEntryId) return s.url;
  try {
    const u = new URL(s.url);
    if (u.hostname !== 'docs.google.com') return s.url;
    if (!u.pathname.endsWith('/viewform')) u.pathname = u.pathname.replace(/\/(edit|formResponse)?$/, '') + '/viewform';
    u.searchParams.set('usp', 'pp_url');
    u.searchParams.set(`entry.${s.trackingEntryId.replace(/^entry\./, '')}`, token);
    return u.toString();
  } catch {
    return s.url;
  }
}

export const PACKS = {
  'deadline-100': { name: 'Gói Cứu Deadline', points: 100, premiumDays: 0, price: 29000 },
  'deadline-300': { name: 'Gói Chạy Nước Rút', points: 300, premiumDays: 0, price: 69000 },
  premium: { name: 'Premium 30 ngày', points: 50, premiumDays: 30, price: 49000 },
} as const;
