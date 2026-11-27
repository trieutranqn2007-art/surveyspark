import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get('ss_device')) {
    const id = crypto.randomUUID();
    res.cookies.set('ss_device', id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 400, secure: process.env.NODE_ENV === 'production' });
  }
  return res;
}

export const config = { matcher: ['/((?!_next/|favicon|hero|.*\\.(?:png|webp|svg|ico)).*)'] };
