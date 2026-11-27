import { get, head, put } from '@vercel/blob';

export const dynamic = 'force-dynamic';

/** Chẩn đoán Blob: so sánh ETag giữa get/head và thử ghi có điều kiện vào file riêng (không đụng dữ liệu thật). */
export async function GET() {
  const out: Record<string, unknown> = {};
  try {
    const g1 = await get('surveyspark/db.json', { access: 'private', useCache: false });
    out.dbGetEtag = g1?.blob.etag;
    out.dbGetCache = g1?.headers.get('cache-control');
    out.dbGetAge = g1?.headers.get('age');
    out.dbGetXCache = g1?.headers.get('x-vercel-cache');
    out.dbSize = g1?.blob.size;
    if (g1?.stream) {
      const d = JSON.parse(await new Response(g1.stream).text());
      out.dbUsers = Object.keys(d.users ?? {}).length;
      out.dbLastSweep = d.lastSweep ? new Date(d.lastSweep).toISOString() : null;
    }
    const h = await head('surveyspark/db.json');
    out.dbHeadEtag = h.etag;
    // thử ifMatch với etag từ get, trên file health riêng
    const k = 'surveyspark/health.json';
    const hg = await get(k, { access: 'private', useCache: false });
    out.healthGetEtag = hg?.blob.etag;
    const hh = await head(k).catch(() => null);
    out.healthHeadEtag = hh?.etag;
    try {
      const r = await put(k, JSON.stringify({ at: Date.now() }), { access: 'private', allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60, ...(hg?.blob.etag ? { ifMatch: hg.blob.etag } : {}) });
      out.putWithGetEtag = 'ok ' + r.etag;
      const hg2 = await get(k, { access: 'private', useCache: false });
      out.getAfterPutEtag = hg2?.blob.etag;
    } catch (e) {
      out.putWithGetEtag = 'FAIL ' + String((e as Error).message).slice(0, 200);
      if (hh?.etag) {
        try {
          const r2 = await put(k, JSON.stringify({ at: Date.now() }), { access: 'private', allowOverwrite: true, addRandomSuffix: false, ifMatch: hh.etag });
          out.putWithHeadEtag = 'ok ' + r2.etag;
        } catch (e2) {
          out.putWithHeadEtag = 'FAIL ' + String((e2 as Error).message).slice(0, 200);
        }
      }
    }
    return Response.json(out);
  } catch (e) {
    return Response.json({ ...out, error: String((e as Error)?.message ?? e) }, { status: 500 });
  }
}
