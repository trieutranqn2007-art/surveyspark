import 'server-only';
import { cookies, headers } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';
import { readDB } from './db';
import type { User } from './types';

const secret = new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-secret-surveyspark-change-me-0123456789');
const COOKIE = 'ss_session';
export const DEVICE_COOKIE = 'ss_device';

export async function createSession(userId: string) {
  const jwt = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
  (await cookies()).set(COOKIE, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function sessionUserId(): Promise<string | null> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return null;
  try {
    const { payload } = await jwtVerify(c, secret);
    return typeof payload.uid === 'string' ? payload.uid : null;
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<User | null> {
  const id = await sessionUserId();
  if (!id) return null;
  const db = await readDB();
  const u = db.users[id];
  if (!u || u.deletedAt) return null;
  if (u.banned) return u;
  return u;
}

export async function deviceId() {
  return (await cookies()).get(DEVICE_COOKIE)?.value ?? 'unknown';
}

export async function ipHash() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
  return crypto.createHash('sha256').update(ip + (process.env.SESSION_SECRET ?? 'salt')).digest('hex').slice(0, 16);
}

/** Strip secrets before sending to client components. */
export function publicUser(u: User) {
  const { passHash: _p, ipHash: _i, deviceIds: _d, ...rest } = u;
  return rest;
}
export type PublicUser = ReturnType<typeof publicUser>;
