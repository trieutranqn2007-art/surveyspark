import 'server-only';
import { promises as fs } from 'fs';
import { cache as reqCache } from 'react';
import { after } from 'next/server';
import path from 'path';
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { DB, emptyDB } from './types';
import { sweep } from './rules';

/**
 * Document store with optimistic concurrency.
 * - Production: one private JSON document in Vercel Blob, written with ETag `ifMatch`
 *   so concurrent writers never overwrite each other (conflict -> re-read -> retry).
 * - Local dev (no BLOB token): a JSON file in .data/.
 */
const KEY = 'surveyspark/db.json';
const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

type Cache = { etag: string | null; data: DB; at: number };
let cache: Cache | null = null;

/** Blob trả ETag dạng yếu W/"..." khi nội dung được nén; ifMatch chỉ nhận dạng mạnh "...". */
const strong = (etag: string | null | undefined) => (etag ? etag.replace(/^W\//, '') : null);

async function streamToString(stream: ReadableStream<Uint8Array>) {
  return await new Response(stream).text();
}

function migrate(d: Partial<DB>): DB {
  return { ...emptyDB(), ...d } as DB;
}

async function loadBlob(fresh: boolean): Promise<Cache> {
  // trong cùng 1 máy chủ, dữ liệu ghi gần nhất luôn nằm sẵn ở bộ nhớ; chỉ hỏi lại Blob sau 3 giây
  if (!fresh && cache && Date.now() - cache.at < 3000) return cache;
  const res = await get(KEY, {
    access: 'private',
    useCache: false,
    ifNoneMatch: cache?.etag ?? undefined,
    headers: { 'accept-encoding': 'identity' },
  });
  if (!res) {
    cache = { etag: null, data: emptyDB(), at: Date.now() };
    return cache;
  }
  if (res.statusCode === 304 && cache) {
    cache = { ...cache, at: Date.now() };
    return cache;
  }
  if (res.statusCode === 200) {
    const text = await streamToString(res.stream);
    cache = { etag: strong(res.blob.etag), data: migrate(JSON.parse(text)), at: Date.now() };
    return cache;
  }
  // 304 without local cache: force full read
  cache = null;
  return loadBlob(true);
}

const FILE = path.join(process.cwd(), '.data', 'db.json');
let fileLock: Promise<unknown> = Promise.resolve();

async function loadFile(): Promise<Cache> {
  try {
    const text = await fs.readFile(FILE, 'utf8');
    return { etag: 'file', data: migrate(JSON.parse(text)), at: Date.now() };
  } catch {
    return { etag: null, data: emptyDB(), at: Date.now() };
  }
}

/** Đọc dữ liệu; được gộp lại trong một lượt tải trang (layout + page chỉ đọc 1 lần). */
export const readDB = reqCache(async (): Promise<DB> => {
  const c = useBlob ? await loadBlob(false) : await loadFile();
  // bảo trì định kỳ (hết hạn phiên, tự duyệt sau 72h) chạy NGẦM sau khi trả trang, không bắt người dùng chờ
  if (Date.now() - c.data.lastSweep > 5 * 60 * 1000 && !sweeping && Date.now() - lastSweepAttempt > 10 * 60 * 1000) {
    sweeping = true;
    lastSweepAttempt = Date.now();
    try {
      after(async () => {
        try {
          await mutate(() => undefined);
        } catch (e) {
          console.error('[db] sweep write failed', e);
        } finally {
          sweeping = false;
        }
      });
    } catch {
      sweeping = false; // ngoài ngữ cảnh request (không dùng được after)
    }
  }
  return c.data;
});
let sweeping = false;
let lastSweepAttempt = 0;

export class ActionError extends Error {}

/** Run fn against the latest DB and persist atomically. fn may throw ActionError to abort. */
export async function mutate<T>(fn: (db: DB) => T): Promise<T extends undefined ? DB : T> {
  if (!useBlob) {
    const run = async () => {
      const c = await loadFile();
      const db = c.data;
      sweep(db);
      const out = fn(db);
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(db));
      return out === undefined ? db : out;
    };
    const p = fileLock.then(run, run);
    fileLock = p.catch(() => undefined);
    return p as never;
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    // lần đầu thử ghi luôn dựa trên bản trong bộ nhớ (nếu còn mới); nếu có người ghi trước, ifMatch sẽ báo xung đột và ta đọc lại
    const c = attempt === 0 && cache && cache.etag && Date.now() - cache.at < 20000 ? cache : await loadBlob(true);
    const db: DB = structuredClone(c.data);
    sweep(db);
    const out = fn(db);
    try {
      const body = JSON.stringify(db);
      const r = await put(KEY, body, {
        access: 'private',
        contentType: 'application/json',
        allowOverwrite: true,
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        ...(c.etag ? { ifMatch: strong(c.etag)! } : {}),
      });
      cache = { etag: strong(r.etag), data: db, at: Date.now() };
      console.log('[db] saved', body.length, 'bytes');
      return (out === undefined ? db : out) as never;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || String((e as Error)?.message).includes('precondition')) {
        cache = null;
        console.warn('[db] write conflict, retry', attempt + 1);
        await new Promise((r) => setTimeout(r, 80 + Math.random() * 250 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw new ActionError('Hệ thống đang bận, vui lòng thử lại sau vài giây.');
}
