import 'server-only';
import { promises as fs } from 'fs';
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

async function streamToString(stream: ReadableStream<Uint8Array>) {
  return await new Response(stream).text();
}

function migrate(d: Partial<DB>): DB {
  return { ...emptyDB(), ...d } as DB;
}

async function loadBlob(fresh: boolean): Promise<Cache> {
  if (!fresh && cache && Date.now() - cache.at < 1200) return cache;
  const res = await get(KEY, {
    access: 'private',
    useCache: false,
    ifNoneMatch: cache?.etag ?? undefined,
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
    cache = { etag: res.blob.etag, data: migrate(JSON.parse(text)), at: Date.now() };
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

export async function readDB(): Promise<DB> {
  const c = useBlob ? await loadBlob(false) : await loadFile();
  // lazy maintenance: expire stale sessions, auto-approve overdue reviews
  if (Date.now() - c.data.lastSweep > 5 * 60 * 1000) {
    try {
      return await mutate(() => undefined);
    } catch (e) {
      console.error('[db] sweep write failed', e);
      return c.data;
    }
  }
  return c.data;
}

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
    const c = await loadBlob(true);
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
        ...(c.etag ? { ifMatch: c.etag } : {}),
      });
      cache = { etag: r.etag, data: db, at: Date.now() };
      console.log('[db] saved', body.length, 'bytes');
      return (out === undefined ? db : out) as never;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || String((e as Error)?.message).includes('precondition')) {
        cache = null;
        await new Promise((r) => setTimeout(r, 60 + Math.random() * 180 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw new ActionError('Hệ thống đang bận, vui lòng thử lại sau vài giây.');
}
