import { get, put } from '@vercel/blob';

export const dynamic = 'force-dynamic';

/** Kiểm tra kết nối Blob: đọc + ghi có điều kiện (ifMatch) vào một file riêng, không đụng dữ liệu thật. */
export async function GET() {
  const key = 'surveyspark/health.json';
  const t0 = Date.now();
  try {
    const cur = await get(key, { access: 'private', useCache: false });
    let n = 0;
    let etag: string | undefined;
    if (cur && cur.statusCode === 200) {
      n = JSON.parse(await new Response(cur.stream).text()).n ?? 0;
      etag = cur.blob.etag;
    }
    const r = await put(key, JSON.stringify({ n: n + 1, at: Date.now() }), {
      access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json',
      ...(etag ? { ifMatch: etag } : {}),
    });
    const db = await get('surveyspark/db.json', { access: 'private', useCache: false });
    return Response.json({ ok: true, writes: n + 1, etag: r.etag, dbExists: !!db, ms: Date.now() - t0 });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error)?.message ?? e) }, { status: 500 });
  }
}
