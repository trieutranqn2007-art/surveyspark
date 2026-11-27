'use client';

import { useActionState, startTransition } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { claimAdmin } from '@/app/actions';
import { Alert } from './ui';

export default function ClaimAdmin() {
  const [state, action, pending] = useActionState(claimAdmin, null);
  return (
    <div className="mx-auto max-w-md px-5 py-20">
      <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="card space-y-4">
        <KeyRound className="h-8 w-8 text-brand-600" />
        <h1 className="text-2xl font-extrabold">Khu vực quản trị</h1>
        <p className="text-sm text-ink-soft">Nhập mã quản trị để nhận quyền admin cho tài khoản đang đăng nhập.</p>
        {state && !state.ok && <Alert>{state.error}</Alert>}
        <input name="key" type="password" required className="input" placeholder="Mã quản trị" />
        <button disabled={pending} className="btn-primary w-full">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Xác nhận</button>
      </form>
    </div>
  );
}
