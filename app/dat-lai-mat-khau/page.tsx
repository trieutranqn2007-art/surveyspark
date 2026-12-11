'use client';

import { useActionState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { resetPassword } from '../actions';
import AuthShell from '@/components/AuthShell';
import { Alert } from '@/components/ui';
import { KeyRound, Loader2 } from 'lucide-react';

function Form() {
  const [state, action, pending] = useActionState(resetPassword, null);
  const t = useSearchParams().get('t') ?? '';
  if (!t) return <div className="space-y-4"><h2 className="text-2xl font-extrabold">Link không hợp lệ</h2><Link href="/quen-mat-khau" className="btn-primary inline-flex w-full justify-center py-3.5">Yêu cầu link mới</Link></div>;
  return (
    <form action={action} className="space-y-4">
      <h2 className="text-2xl font-extrabold">Đặt mật khẩu mới</h2>
      {state && !state.ok && <Alert>{state.error} {state.error.includes('link mới') && <Link href="/quen-mat-khau" className="font-semibold underline">Gửi lại</Link>}</Alert>}
      <input type="hidden" name="t" value={t} />
      <div>
        <label className="label">Mật khẩu mới</label>
        <input name="password" type="password" required minLength={8} className="input" placeholder="Ít nhất 8 ký tự" autoComplete="new-password" />
      </div>
      <div>
        <label className="label">Nhập lại mật khẩu mới</label>
        <input name="password2" type="password" required minLength={8} className="input" autoComplete="new-password" />
      </div>
      <button disabled={pending} className="btn-primary w-full py-3.5 text-base">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />} Lưu mật khẩu mới
      </button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <AuthShell title={<>Mật khẩu mới,<br /><span className="text-gradient">khởi đầu mới!</span></>} sub="Chọn mật khẩu bạn dễ nhớ nhưng người khác khó đoán.">
      <Suspense><Form /></Suspense>
    </AuthShell>
  );
}
