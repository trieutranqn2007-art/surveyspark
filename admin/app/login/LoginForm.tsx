'use client';
import { useActionState } from 'react';
import { login } from '@/app/actions';

export default function LoginForm() {
  const [state, run, pending] = useActionState(login, null);
  return (
    <form action={run} className="space-y-3">
      <div><label className="label">Email</label><input name="email" type="email" required autoComplete="username" className="input py-2" /></div>
      <div><label className="label">Mật khẩu</label><input name="password" type="password" required autoComplete="current-password" className="input py-2" /></div>
      {state && !state.ok && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700">{state.msg}</p>}
      <button disabled={pending} className="btn btn-primary w-full py-2.5 text-[14px]">{pending ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
    </form>
  );
}
