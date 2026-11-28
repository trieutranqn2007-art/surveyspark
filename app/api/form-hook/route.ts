import { mutate } from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

/**
 * Google Form -> SurveySpark. Apps Script gắn vào form gọi endpoint này mỗi khi có người bấm "Gửi":
 *   { key: "<surveyId>.<hookSecret>", token: "SS-XXXXXX", submittedAt: <ms> }
 * Nhờ đó web biết CHẮC phiếu đã được nộp, và nộp lúc nào (đo thời gian làm bài chính xác).
 */
export async function POST(req: Request) {
  let body: { key?: string; token?: string; submittedAt?: number };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
  const [surveyId, secret] = String(body.key ?? '').split('.');
  const token = String(body.token ?? '').trim().toUpperCase();
  if (!surveyId || !secret) return Response.json({ ok: false, error: 'missing key' }, { status: 400 });
  try {
    const result = await mutate((db) => {
      const s = db.surveys[surveyId];
      const a = Buffer.from(s?.hookSecret ?? '');
      const b = Buffer.from(secret);
      if (!s || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return 'forbidden';
      s.hookLastAt = Date.now();
      if (token === 'TEST' || token === 'SS-TEST00') return 'test-ok';
      const r = Object.values(db.responses).find((x) => x.surveyId === s.id && x.token === token);
      if (!r) {
        s.hookUnmatched = (s.hookUnmatched ?? 0) + 1;
        return 'unmatched';
      }
      if (!r.formSubmittedAt) {
        const t = Number(body.submittedAt) || Date.now();
        r.formSubmittedAt = Math.min(Date.now(), Math.max(r.startedAt, t));
      }
      return 'ok';
    });
    if (result === 'forbidden') return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });
    return Response.json({ ok: true, result });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message) }, { status: 500 });
  }
}
