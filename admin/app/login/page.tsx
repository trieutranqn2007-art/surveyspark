import { redirect } from 'next/navigation';
import { sessionId } from '@/lib/auth';
import { readDB } from '@/lib/db';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ 'het-quyen'?: string }> }) {
  const id = await sessionId();
  const lost = (await searchParams)['het-quyen'];
  if (id && !lost) {
    const u = (await readDB()).users[id];
    if (u?.role === 'admin' && !u.banned) redirect('/');
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-[380px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <img src="/icon.png" alt="" className="h-10 w-10 rounded-xl" />
          <div className="leading-tight">
            <div className="text-[18px] font-bold">SurveySpark</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-peach-600">Trang quản trị</div>
          </div>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-white p-6 shadow-sticker">
          <h1 className="text-[18px] font-bold">Đăng nhập quản trị</h1>
          <p className="mb-4 mt-1 text-[13px] text-ink-mute">Dùng email và mật khẩu tài khoản SurveySpark đã có quyền admin.</p>
          {lost && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Phiên đã hết hạn hoặc tài khoản không còn quyền admin.</p>}
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
