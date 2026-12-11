'use client';

import { useActionState, Suspense, startTransition } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { login } from '../actions';
import AuthShell from '@/components/AuthShell';
import { Alert } from '@/components/ui';
import { Loader2, LogIn } from 'lucide-react';

function Form() {
  const [state, action, pending] = useActionState(login, null);
  const sp = useSearchParams();
  const next = sp.get('next') ?? '';
  const changed = sp.get('doi-mk') === '1';
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-4">
      <h2 className="text-2xl font-extrabold">Đăng nhập</h2>
      <p className="text-sm text-ink-soft">Chưa có tài khoản? <Link href="/dang-ky" className="font-semibold text-brand-600 hover:underline">Đăng ký miễn phí</Link></p>
      {changed && !state && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">Đã đổi mật khẩu. Đăng nhập bằng mật khẩu mới nhé.</p>}
      {state && !state.ok && <Alert>{state.error}</Alert>}
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label">Email</label>
        <input name="email" type="email" required className="input" placeholder="ban@truong.edu.vn" autoComplete="email" />
      </div>
      <div>
        <div className="flex items-center justify-between"><label className="label">Mật khẩu</label><Link href="/quen-mat-khau" className="mb-1.5 text-xs font-semibold text-brand-600 hover:underline">Quên mật khẩu?</Link></div>
        <input name="password" type="password" required className="input" placeholder="••••••••" autoComplete="current-password" />
      </div>
      <button disabled={pending} className="btn-primary w-full py-3.5 text-base">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />} Đăng nhập
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell title={<>Chào mừng<br /><span className="text-gradient">quay trở lại!</span></>} sub="Form của bạn đang chờ thêm phiếu, còn bạn bè đang chờ bạn giúp một tay.">
      <Suspense><Form /></Suspense>
    </AuthShell>
  );
}
