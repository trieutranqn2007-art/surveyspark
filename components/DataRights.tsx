'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Download, Trash2, Loader2, ShieldCheck } from 'lucide-react';
import { deleteAccount } from '@/app/actions';
import { Alert } from './ui';

export default function DataRights({ consentAt }: { consentAt?: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, null);
  return (
    <div className="card mt-6">
      <p className="flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-brand-600" /> Dữ liệu của bạn</p>
      <p className="mt-1 text-sm text-ink-soft">
        {consentAt ? <>Bạn đồng ý <Link href="/chinh-sach-bao-mat" className="font-semibold text-brand-600 underline">Chính sách bảo mật</Link> ngày {new Date(consentAt).toLocaleDateString('vi-VN')}. </> : <>Xem <Link href="/chinh-sach-bao-mat" className="font-semibold text-brand-600 underline">Chính sách bảo mật</Link>. </>}
        Chủ khảo sát chỉ thấy bí danh của bạn, không thấy tên hay email.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href="/api/my-data" className="btn-soft text-sm"><Download className="h-4 w-4" /> Tải dữ liệu của tôi</a>
        <button type="button" onClick={() => setOpen((v) => !v)} className="btn-danger text-sm"><Trash2 className="h-4 w-4" /> Xoá tài khoản</button>
      </div>
      {open && (
        <form action={action} className="mt-4 space-y-2 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4">
          <p className="text-sm font-semibold text-rose-700">Xoá vĩnh viễn: họ tên, email, hồ sơ bị xoá ngay; điểm còn lại bị huỷ; khảo sát đang chạy bị đóng. Không thể hoàn tác.</p>
          <input name="password" type="password" required className="input" placeholder="Nhập mật khẩu để xác nhận" />
          <input name="confirm" required className="input" placeholder="Gõ XOA để xác nhận" autoComplete="off" />
          {state && !state.ok && <Alert>{state.error}</Alert>}
          <button disabled={pending} className="btn-danger w-full">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Xoá vĩnh viễn tài khoản</button>
        </form>
      )}
    </div>
  );
}
