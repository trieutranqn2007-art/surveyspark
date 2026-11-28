'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { Check, X, Loader2 } from 'lucide-react';
import { adminPurchase } from '@/app/actions';
import { Alert } from './ui';

type Row = { id: string; ref: string; pack: string; price: number; status: string; at: number; claimedAt?: number; decidedAt?: number; decidedBy?: string; buyer: string; email: string };

const ST: Record<string, [string, string]> = {
  pending: ['Chưa báo CK', 'bg-ink/5 text-ink-mute'],
  claimed: ['Đã báo chuyển', 'bg-amber-100 text-amber-800'],
  approved: ['Đã duyệt', 'bg-emerald-50 text-emerald-700'],
  rejected: ['Từ chối', 'bg-rose-50 text-rose-700'],
  cancelled: ['Đã huỷ', 'bg-ink/5 text-ink-mute'],
};

export default function PayAdminList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [f, setF] = useState<'claimed' | 'all'>(rows.some((r) => r.status === 'claimed') ? 'claimed' : 'all');
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);
  const list = useMemo(() => rows.filter((r) => f === 'all' || r.status === 'claimed' || r.status === 'pending'), [rows, f]);
  const act = (id: string, d: 'approved' | 'rejected') => start(async () => {
    const r = await adminPurchase(id, d);
    setMsg(r.ok ? { tone: 'good', t: d === 'approved' ? 'Đã kích hoạt và gửi email cho người mua.' : 'Đã từ chối và gửi email cho người mua.' } : { tone: 'bad', t: r.error });
    router.refresh();
  });
  return (
    <div className="card p-0">
      <div className="flex gap-2 border-b border-brand-100 p-3">
        {([['claimed', `Cần xử lý (${rows.filter((r) => r.status === 'claimed' || r.status === 'pending').length})`], ['all', `Tất cả (${rows.length})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setF(k)} className={clsx('btn py-2', f === k ? 'bg-brand-600 text-white' : 'btn-soft')}>{l}</button>
        ))}
      </div>
      {msg && <div className="p-3 pb-0"><Alert tone={msg.tone}>{msg.t}</Alert></div>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink-mute">
            <tr><th className="p-4">Nội dung CK</th><th className="p-4">Người mua</th><th className="p-4">Gói</th><th className="p-4">Số tiền</th><th className="p-4">Thời gian</th><th className="p-4">Trạng thái</th><th className="p-4"></th></tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className={clsx('border-t border-brand-50', r.status === 'claimed' && 'bg-amber-50/50')}>
                <td className="p-4 font-mono font-bold text-brand-700">{r.ref}</td>
                <td className="p-4"><p className="font-semibold">{r.buyer}</p><p className="text-xs text-ink-mute">{r.email}</p></td>
                <td className="p-4">{r.pack}</td>
                <td className="p-4 font-bold">{r.price.toLocaleString('vi-VN')}đ</td>
                <td className="p-4 text-xs text-ink-soft">Tạo {new Date(r.at).toLocaleString('vi-VN')}{r.claimedAt && <><br />Báo CK {new Date(r.claimedAt).toLocaleString('vi-VN')}</>}{r.decidedAt && <><br />Xử lý {new Date(r.decidedAt).toLocaleString('vi-VN')}</>}</td>
                <td className="p-4"><span className={clsx('chip', ST[r.status]?.[1])}>{ST[r.status]?.[0]}</span></td>
                <td className="p-4">
                  {(r.status === 'claimed' || r.status === 'pending') && (
                    <div className="flex gap-1.5">
                      <button disabled={busy} onClick={() => act(r.id, 'approved')} className="btn bg-emerald-500 px-3 py-1.5 text-white" title="Đã nhận tiền – kích hoạt">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}</button>
                      <button disabled={busy} onClick={() => act(r.id, 'rejected')} className="btn-danger px-3 py-1.5" title="Chưa nhận được"><X className="h-4 w-4" /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-10 text-center text-ink-mute">Không có giao dịch nào cần xử lý ✨</p>}
      </div>
    </div>
  );
}
