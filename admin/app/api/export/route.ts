import { NextResponse } from 'next/server';
import { sessionId } from '@/lib/auth';
import { readDB } from '@/lib/db';
import { TX_LABEL, PURCHASE_LABEL, SURVEY_LABEL } from '@/lib/stats';
import { surveyCounts } from '@/lib/shared/rules';

export const dynamic = 'force-dynamic';

const iso = (t?: number) => (t ? new Date(t + 7 * 3600_000).toISOString().replace('T', ' ').slice(0, 19) : '');
function csv(rows: (string | number | undefined)[][]) {
  return '﻿' + rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
}

export async function GET(req: Request) {
  const id = await sessionId();
  const db = await readDB();
  const me = id ? db.users[id] : undefined;
  if (!me || me.role !== 'admin' || me.banned) return new NextResponse('Không có quyền', { status: 401 });
  const type = new URL(req.url).searchParams.get('type');
  const name = (uid: string) => db.users[uid]?.name ?? '';
  const email = (uid: string) => db.users[uid]?.email ?? '';
  let rows: (string | number | undefined)[][];
  if (type === 'purchases') {
    rows = [['Mã CK', 'Người mua', 'Email', 'Gói', 'Số tiền (VND)', 'Điểm', 'Ngày Premium', 'Trạng thái', 'Tạo đơn', 'Báo đã chuyển', 'Xử lý lúc', 'Ghi chú'],
      ...Object.values(db.purchases).sort((a, b) => a.at - b.at).map((p) => [p.ref, name(p.userId), email(p.userId), p.pack, p.price, p.points, p.premiumDays, PURCHASE_LABEL[p.status], iso(p.at), iso(p.claimedAt), iso(p.decidedAt), p.note])];
  } else if (type === 'txs') {
    rows = [['Thời gian', 'Người dùng', 'Email', 'Loại', 'Nội dung', 'Điểm'], ...db.txs.map((t) => [iso(t.at), name(t.userId), email(t.userId), TX_LABEL[t.kind] ?? t.kind, t.note, t.amount])];
  } else if (type === 'surveys') {
    rows = [['Mã', 'Tiêu đề', 'Lĩnh vực', 'Chủ form', 'Trạng thái', 'Thưởng', 'Mục tiêu', 'Hợp lệ', 'Chờ duyệt', 'Bị loại', 'Báo cáo', 'Tạo lúc'],
      ...Object.values(db.surveys).map((s) => { const c = surveyCounts(db, s.id); return [s.id, s.title, s.field, name(s.ownerId), SURVEY_LABEL[s.status], s.reward, s.target, c.approved, c.pending, c.rejected + c.auto, s.reports.length, iso(s.createdAt)]; })];
  } else {
    rows = [['Mã', 'Tên', 'Email', 'Trường', 'Ngành', 'Năm', 'Giới tính', 'Khu vực', 'Điểm', 'Uy tín', 'Hợp lệ', 'Bị loại', 'Premium tới', 'Xác nhận email', 'Quyền', 'Đình chỉ', 'Đăng ký'],
      ...Object.values(db.users).filter((u) => !u.deletedAt).map((u) => [u.id, u.name, u.email, u.school, u.major, u.year, u.gender, u.region, u.points, u.reputation, u.approvedCount, u.rejectedCount, iso(u.premiumUntil), u.emailVerified ? 'có' : 'không', u.role, u.banned ? 'có' : '', iso(u.createdAt)])];
  }
  return new NextResponse(csv(rows), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="surveyspark-${type ?? 'users'}-${iso(Date.now()).slice(0, 10)}.csv"` } });
}
