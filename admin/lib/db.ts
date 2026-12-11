import 'server-only';
import { promises as fs } from 'fs';
import { cache as reqCache } from 'react';
import path from 'path';
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { DB, emptyDB } from './shared/types';
import { sweep, uid } from './shared/rules';

/**
 * Dùng CHUNG kho dữ liệu với app người dùng (cùng file surveyspark/db.json trên Vercel Blob).
 * Ghi có khoá lạc quan (ETag ifMatch) nên app admin và app người dùng không bao giờ ghi đè lên nhau.
 */
const KEY = 'surveyspark/db.json';
const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const FILE = process.env.LOCAL_DB_FILE || path.join(process.cwd(), '..', '.data', 'db.json');

export type AuditEntry = { id: string; at: number; adminId: string; adminName: string; action: string; target: string; detail?: string };
export type AdminDB = DB & { adminLog?: AuditEntry[] };

const strong = (e: string | null | undefined) => (e ? e.replace(/^W\//, '') : null);
const migrate = (d: Partial<DB>): AdminDB => ({ ...emptyDB(), ...d }) as AdminDB;

async function loadBlob(): Promise<{ etag: string | null; data: AdminDB }> {
  const res = await get(KEY, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
  if (!res || res.statusCode !== 200) return { etag: null, data: migrate({}) };
  const text = await new Response(res.stream).text();
  return { etag: strong(res.blob.etag), data: migrate(JSON.parse(text)) };
}
async function loadFile(): Promise<{ etag: string | null; data: AdminDB }> {
  try { return { etag: 'file', data: migrate(JSON.parse(await fs.readFile(FILE, 'utf8'))) }; }
  catch { return { etag: null, data: migrate({}) }; }
}

/** Admin luôn đọc bản mới nhất (không cache giữa các request) để số liệu chính xác. */
export const readDB = reqCache(async (): Promise<AdminDB> => (useBlob ? await loadBlob() : await loadFile()).data);

export class ActionError extends Error {}

let fileLock: Promise<unknown> = Promise.resolve();

export async function mutate<T>(fn: (db: AdminDB) => T): Promise<T> {
  if (!useBlob) {
    const run = async () => {
      const db = (await loadFile()).data;
      sweep(db);
      const out = fn(db);
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(db));
      return out;
    };
    const p = fileLock.then(run, run);
    fileLock = p.catch(() => undefined);
    return p;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const c = await loadBlob();
    const db = c.data;
    sweep(db);
    const out = fn(db);
    try {
      await put(KEY, JSON.stringify(db), {
        access: 'private', contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60,
        ...(c.etag ? { ifMatch: c.etag } : {}),
      });
      return out;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || String((e as Error)?.message).includes('precondition')) {
        await new Promise((r) => setTimeout(r, 80 + Math.random() * 250 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw new ActionError('Dữ liệu đang được ghi liên tục, vui lòng thử lại sau vài giây.');
}

export function audit(db: AdminDB, admin: { id: string; name: string }, action: string, target: string, detail?: string) {
  db.adminLog = db.adminLog ?? [];
  db.adminLog.push({ id: uid('a'), at: Date.now(), adminId: admin.id, adminName: admin.name, action, target, detail });
  if (db.adminLog.length > 3000) db.adminLog.splice(0, db.adminLog.length - 3000);
}
