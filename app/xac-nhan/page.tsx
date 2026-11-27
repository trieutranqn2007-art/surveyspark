import Link from 'next/link';
import { verifyEmail } from '../actions';
import { Sparkles, Star4 } from '@/components/ui';
import { CheckCircle2, XCircle } from 'lucide-react';

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const r = token ? await verifyEmail(token) : ({ ok: false, error: 'Thiếu mã xác nhận.' } as const);
  return (
    <div className="relative mx-auto max-w-lg px-5 py-20">
      <Sparkles count={12} />
      <div className="card relative text-center">
        <Star4 className="absolute -right-3 -top-3 h-8 w-8 animate-twinkle text-pink-400" />
        {r.ok ? (
          <>
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
            <h1 className="mt-4 text-2xl font-extrabold">{r.already ? 'Email đã được xác nhận trước đó' : 'Xác nhận email thành công!'}</h1>
            <p className="mt-2 text-ink-soft">
              {r.points ? <>Bạn vừa nhận <b className="text-amber-600">+{r.points} điểm chào mừng</b>. Bắt đầu điền khảo sát để tích thêm nhé ✨</> : 'Tài khoản của bạn đã sẵn sàng.'}
            </p>
            <Link href="/khao-sat" className="btn-primary mt-6 px-7 py-3.5">Đi điền khảo sát</Link>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-16 w-16 text-rose-500" />
            <h1 className="mt-4 text-2xl font-extrabold">Không xác nhận được</h1>
            <p className="mt-2 text-ink-soft">{r.error}</p>
            <Link href="/ho-so" className="btn-primary mt-6 px-7 py-3.5">Gửi lại email xác nhận</Link>
          </>
        )}
      </div>
    </div>
  );
}
