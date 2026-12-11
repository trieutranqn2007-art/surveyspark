import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDB } from '@/lib/db';
import { sendPurchaseResultEmail } from '@/lib/mail';

/** App quản trị (dự án riêng) gọi vào đây để gửi email kết quả thanh toán, vì thông tin Gmail chỉ nằm ở app này. */
export async function POST(req: Request) {
  const key = process.env.INTERNAL_KEY ?? '';
  const got = req.headers.get('x-internal-key') ?? '';
  if (key.length < 16 || got.length !== key.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(key))) return new NextResponse('forbidden', { status: 403 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  const db = await readDB();
  const p = id ? db.purchases[id] : undefined;
  const u = p ? db.users[p.userId] : undefined;
  if (!p || !u || (p.status !== 'approved' && p.status !== 'rejected')) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    await sendPurchaseResultEmail(p, { name: u.name, email: u.email });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[mail] internal purchase mail failed', e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
