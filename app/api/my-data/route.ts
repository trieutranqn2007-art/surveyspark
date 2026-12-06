import { NextResponse } from 'next/server';
import { readDB } from '@/lib/db';
import { sessionUserId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Quyền truy cập dữ liệu: trả về toàn bộ dữ liệu cá nhân của người đang đăng nhập (JSON). */
export async function GET() {
  const sid = await sessionUserId();
  if (!sid) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });
  const db = await readDB();
  const u = db.users[sid];
  if (!u) return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passHash, ...account } = u;
  const data = {
    exportedAt: new Date().toISOString(),
    note: 'Dữ liệu SurveySpark lưu về bạn. Câu trả lời khảo sát nằm trên Google Forms/Microsoft Forms của chủ khảo sát, không nằm ở đây.',
    account,
    responses: Object.values(db.responses).filter((r) => r.userId === u.id).map((r) => ({ ...r, surveyTitle: db.surveys[r.surveyId]?.title })),
    surveys: Object.values(db.surveys).filter((s) => s.ownerId === u.id).map(({ hookSecret, completionCode, ...s }) => s),
    pointsHistory: db.txs.filter((t) => t.userId === u.id),
    purchases: Object.values(db.purchases ?? {}).filter((p) => p.userId === u.id),
    notifications: db.notifs.filter((n) => n.userId === u.id),
  };
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="surveyspark-du-lieu-cua-toi.json"`, 'cache-control': 'no-store' },
  });
}
