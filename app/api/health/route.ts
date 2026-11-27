import { mutate, readDB } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Kiểm tra sức khoẻ: đọc + ghi thật vào dữ liệu (ghi không đổi gì, chỉ chạy bảo trì định kỳ). */
export async function GET() {
  const t0 = Date.now();
  try {
    const db = await mutate(() => undefined);
    const t1 = Date.now();
    await readDB();
    return Response.json({
      ok: true,
      users: Object.keys(db.users).length,
      surveys: Object.keys(db.surveys).length,
      responses: Object.keys(db.responses).length,
      writeMs: t1 - t0,
      readMs: Date.now() - t1,
    });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error)?.message ?? e), ms: Date.now() - t0 }, { status: 500 });
  }
}
