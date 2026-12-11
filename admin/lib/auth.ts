import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { readDB } from './db';

const secret = new TextEncoder().encode(process.env.ADMIN_SESSION_SECRET || 'dev-admin-secret-change-me-0123456789abcdef');
export const COOKIE = 'ssa_session';

export async function createSession(userId: string) {
  const jwt = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('12h').sign(secret);
  (await cookies()).set(COOKIE, jwt, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 60 * 60 * 12 });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

export async function sessionId(): Promise<string | null> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return null;
  try { const { payload } = await jwtVerify(c, secret); return typeof payload.uid === 'string' ? payload.uid : null; } catch { return null; }
}

/** Chỉ tài khoản có quyền admin trong dữ liệu (và không bị đình chỉ) mới vào được. Mất quyền là bị đẩy ra ngay. */
export async function requireAdmin() {
  const id = await sessionId();
  if (!id) redirect('/login');
  const u = (await readDB()).users[id];
  if (!u || u.role !== 'admin' || u.banned || u.deletedAt) redirect('/login?het-quyen=1');
  return u;
}
