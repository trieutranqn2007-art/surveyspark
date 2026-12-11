'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { requestPasswordReset } from '../actions';
import AuthShell from '@/components/AuthShell';
import { Alert } from '@/components/ui';
import { Loader2, Mail, MailCheck } from 'lucide-react';

export default function ForgotPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <AuthShell title={<>Quên mật khẩu?<br /><span className="text-gradient">Không sao cả!</span></>} sub="Nhập email đã đăng ký, SurveySpark sẽ gửi link để bạn đặt mật khẩu mới.">
      {state?.ok ? (
        <div className="space-y-4">
          <MailCheck className="h-10 w-10 text-brand-500" />
          <h2 className="text-2xl font-extrabold">Kiểm tra hộp thư nhé</h2>
          <p className="text-sm text-ink-soft">Nếu email này đã đăng ký SurveySpark, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút. Link có hiệu lực 1 giờ. Không thấy thì xem thêm mục <b>Spam</b> hoặc <b>Quảng cáo</b>.</p>
          <Link href="/dang-nhap" className="btn-primary inline-flex w-full justify-center py-3.5 text-base">Quay lại đăng nhập</Link>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          <h2 className="text-2xl font-extrabold">Quên mật khẩu</h2>
          <p className="text-sm text-ink-soft">Nhớ ra rồi? <Link href="/dang-nhap" className="font-semibold text-brand-600 hover:underline">Đăng nhập</Link></p>
          {state && !state.ok && <Alert>{state.error}</Alert>}
          <div>
            <label className="label">Email đã đăng ký</label>
            <input name="email" type="email" required className="input" placeholder="ban@truong.edu.vn" autoComplete="email" />
          </div>
          <button disabled={pending} className="btn-primary w-full py-3.5 text-base">
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-5 w-5" />} Gửi link đặt lại mật khẩu
          </button>
        </form>
      )}
    </AuthShell>
  );
}
