import type { AdminDB } from './db';
import type { User } from './shared/types';
import { isLocked, isPremium, ownerStats, RULES } from './shared/rules';
import { dayKey, monthKey } from './format';

export const DAY = 86400_000;

/** Dãy N ngày gần nhất (giờ VN), mỗi phần tử { key, label }. */
export function lastDays(n: number) {
  const out: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = dayKey(Date.now() - i * DAY);
    out.push({ key: k, label: `${k.slice(8, 10)}/${k.slice(5, 7)}` });
  }
  return out;
}
export function lastMonths(n: number) {
  const out: { key: string; label: string }[] = [];
  const d = new Date(Date.now() + 7 * 3600_000);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    const k = m.toISOString().slice(0, 7);
    out.push({ key: k, label: `T${Number(k.slice(5, 7))}/${k.slice(2, 4)}` });
  }
  return out;
}
function bucket<T>(items: T[], at: (x: T) => number | undefined, val: (x: T) => number, keys: { key: string }[], keyFn = dayKey) {
  const m = new Map(keys.map((k) => [k.key, 0]));
  for (const x of items) {
    const t = at(x);
    if (!t) continue;
    const k = keyFn(t);
    if (m.has(k)) m.set(k, m.get(k)! + val(x));
  }
  return keys.map((k) => m.get(k.key)!);
}

export const liveUsers = (db: AdminDB) => Object.values(db.users).filter((u) => !u.deletedAt);
export const approvedPurchases = (db: AdminDB) => Object.values(db.purchases).filter((p) => p.status === 'approved');

/** Cờ rủi ro của một tài khoản (dùng chung cho danh sách, chi tiết và trang kiểm duyệt). */
export function userFlags(db: AdminDB, u: User, deviceMap?: Map<string, string[]>) {
  const flags: string[] = [];
  const dm = deviceMap ?? deviceGroups(db);
  if (u.deviceIds.some((d) => d !== 'unknown' && (dm.get(d)?.length ?? 0) > 1)) flags.push('Chung thiết bị');
  const os = ownerStats(db, u.id);
  if (os.flagged) flags.push(`Chủ form loại ${Math.round((1 - os.approveRate) * 100)}% phiếu`);
  if (u.reputation < 50) flags.push('Uy tín thấp');
  const strikes = u.strikes.filter((s) => !s.revoked && Date.now() - s.at < RULES.strikeWindowMs).length;
  if (strikes >= 2) flags.push(`${strikes} cảnh cáo`);
  if (isLocked(u)) flags.push('Đang khoá');
  if (u.banned) flags.push('Đình chỉ');
  return flags;
}
export function deviceGroups(db: AdminDB) {
  const m = new Map<string, string[]>();
  for (const u of liveUsers(db)) for (const d of u.deviceIds) if (d !== 'unknown') m.set(d, [...(m.get(d) ?? []), u.id]);
  return m;
}

/** Danh sách việc admin cần xử lý, sắp theo mức độ gấp. */
export function todo(db: AdminDB) {
  const claimed = Object.values(db.purchases).filter((p) => p.status === 'claimed');
  const disputes = Object.values(db.responses).filter((r) => r.dispute?.status === 'open');
  const reported = Object.values(db.surveys).filter((s) => s.status === 'hidden' || (s.reports.length > 0 && s.status !== 'closed'));
  const stalePending = Object.values(db.responses).filter((r) => r.status === 'pending' && r.submittedAt && Date.now() - r.submittedAt > 48 * 3600_000);
  const dm = deviceGroups(db);
  const risky = liveUsers(db).filter((u) => !u.banned && userFlags(db, u, dm).some((f) => f !== 'Đang khoá'));
  return { claimed, disputes, reported, stalePending, risky, total: claimed.length + disputes.length + reported.length };
}

export function overview(db: AdminDB) {
  const users = liveUsers(db);
  const now = Date.now();
  const rs = Object.values(db.responses);
  const ap = approvedPurchases(db);
  const thisMonth = monthKey(now);
  const lastMonth = monthKey(new Date(new Date(now + 7 * 3600_000).setUTCDate(0)).getTime() - 7 * 3600_000);
  const rev = (k: string) => ap.filter((p) => monthKey(p.decidedAt ?? p.at) === k).reduce((a, p) => a + p.price, 0);
  return {
    users: users.length,
    newUsers7: users.filter((u) => now - u.createdAt < 7 * DAY).length,
    verified: users.filter((u) => u.emailVerified).length,
    premium: users.filter(isPremium).length,
    banned: users.filter((u) => u.banned).length,
    locked: users.filter(isLocked).length,
    activeSurveys: Object.values(db.surveys).filter((s) => s.status === 'active').length,
    surveys: Object.keys(db.surveys).length,
    responses: rs.filter((r) => r.status !== 'started' && r.status !== 'expired').length,
    responsesToday: rs.filter((r) => r.submittedAt && dayKey(r.submittedAt) === dayKey(now)).length,
    pending: rs.filter((r) => r.status === 'pending').length,
    approved: rs.filter((r) => r.status === 'approved').length,
    revenueMonth: rev(thisMonth),
    revenuePrevMonth: rev(lastMonth),
    revenueTotal: ap.reduce((a, p) => a + p.price, 0),
    activeUsers7: new Set(rs.filter((r) => now - r.startedAt < 7 * DAY).map((r) => r.userId)).size,
  };
}

export function series(db: AdminDB, n = 30) {
  const keys = lastDays(n);
  const users = liveUsers(db);
  const rs = Object.values(db.responses);
  return {
    keys,
    signups: bucket(users, (u) => u.createdAt, () => 1, keys),
    responses: bucket(rs, (r) => r.submittedAt, () => 1, keys),
    approved: bucket(rs.filter((r) => r.status === 'approved'), (r) => r.reviewedAt, () => 1, keys),
    revenue: bucket(approvedPurchases(db), (p) => p.decidedAt ?? p.at, (p) => p.price, keys),
    surveys: bucket(Object.values(db.surveys), (s) => s.createdAt, () => 1, keys),
  };
}

export function finance(db: AdminDB) {
  const all = Object.values(db.purchases);
  const ap = approvedPurchases(db);
  const users = liveUsers(db);
  const months = lastMonths(12);
  const days = lastDays(30);
  const byPack = new Map<string, { count: number; revenue: number; points: number }>();
  for (const p of ap) {
    const e = byPack.get(p.pack) ?? { count: 0, revenue: 0, points: 0 };
    e.count++; e.revenue += p.price; e.points += p.points;
    byPack.set(p.pack, e);
  }
  const buyers = new Map<string, { revenue: number; count: number; last: number }>();
  for (const p of ap) {
    const e = buyers.get(p.userId) ?? { revenue: 0, count: 0, last: 0 };
    e.revenue += p.price; e.count++; e.last = Math.max(e.last, p.decidedAt ?? p.at);
    buyers.set(p.userId, e);
  }
  const revenue = ap.reduce((a, p) => a + p.price, 0);
  const finished = all.filter((p) => p.status === 'approved' || p.status === 'rejected' || p.status === 'cancelled');

  // kinh tế điểm
  const kinds = new Map<string, { in: number; out: number }>();
  for (const t of db.txs) {
    const e = kinds.get(t.kind) ?? { in: 0, out: 0 };
    if (t.amount >= 0) e.in += t.amount; else e.out += -t.amount;
    kinds.set(t.kind, e);
  }
  const rs = Object.values(db.responses);
  const fees = rs.filter((r) => r.status === 'approved').reduce((a, r) => a + Math.max(0, (r.cost ?? r.reward) - r.reward), 0);
  const escrowOpen = rs.filter((r) => r.status === 'started' || r.status === 'pending').reduce((a, r) => a + (r.cost ?? r.reward), 0);
  const circulating = users.reduce((a, u) => a + Math.max(0, u.points), 0);
  const pointPrice = 29000 / 100; // giá bán lẻ thấp nhất: 290đ / điểm

  return {
    revenue,
    revenueByMonth: bucket(ap, (p) => p.decidedAt ?? p.at, (p) => p.price, months, monthKey),
    ordersByMonth: bucket(ap, (p) => p.decidedAt ?? p.at, () => 1, months, monthKey),
    months,
    revenueByDay: bucket(ap, (p) => p.decidedAt ?? p.at, (p) => p.price, days),
    days,
    orders: ap.length,
    aov: ap.length ? revenue / ap.length : 0,
    payingUsers: buyers.size,
    conversion: users.length ? buyers.size / users.length : 0,
    arppu: buyers.size ? revenue / buyers.size : 0,
    repeatBuyers: [...buyers.values()].filter((b) => b.count > 1).length,
    pendingValue: all.filter((p) => p.status === 'claimed').reduce((a, p) => a + p.price, 0),
    pendingCount: all.filter((p) => p.status === 'claimed').length,
    approvalRate: finished.length ? ap.length / finished.length : 0,
    rejected: all.filter((p) => p.status === 'rejected').length,
    cancelled: all.filter((p) => p.status === 'cancelled').length,
    byPack: [...byPack.entries()].map(([pack, v]) => ({ pack, ...v })).sort((a, b) => b.revenue - a.revenue),
    topBuyers: [...buyers.entries()].map(([id, v]) => ({ id, name: db.users[id]?.name ?? '—', email: db.users[id]?.email ?? '', ...v })).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    points: {
      kinds: [...kinds.entries()].map(([kind, v]) => ({ kind, ...v })),
      fees,
      escrowOpen,
      circulating,
      liability: circulating * pointPrice,
      sold: ap.reduce((a, p) => a + p.points, 0),
    },
  };
}

export const TX_LABEL: Record<string, string> = {
  welcome: 'Thưởng chào mừng', escrow: 'Giữ điểm khi có người điền', refund: 'Hoàn điểm', earn: 'Điền khảo sát', purchase: 'Mua gói / đổi điểm',
  admin: 'Admin / thưởng mời bạn', boost: 'Đẩy khảo sát', dispute: 'Khiếu nại',
};
export const PURCHASE_LABEL: Record<string, string> = { pending: 'Chưa chuyển', claimed: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', cancelled: 'Đã huỷ' };
export const RESPONSE_LABEL: Record<string, string> = { started: 'Đang làm', pending: 'Chờ duyệt', approved: 'Hợp lệ', rejected: 'Bị loại', auto_rejected: 'Hệ thống loại', expired: 'Hết hạn' };
export const SURVEY_LABEL: Record<string, string> = { active: 'Đang chạy', paused: 'Tạm dừng', closed: 'Đã đóng', hidden: 'Bị ẩn' };
