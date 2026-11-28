'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { decidePurchaseByToken } from '@/app/actions';
import { Alert } from './ui';

type P = { ref: string; pack: string; price: number; status: string; points: number; premiumDays: number; claimedAt: number | null; at: number };

const ST: Record<string, [string, string]> = {
  pending: ['Chưa báo chuyển khoản', 'bg-ink/5 text-ink-mute'],
  claimed: ['Đã báo chuyển khoản', 'bg-amber-50 text-amber-700'],
  approved: ['Đã duyệt', 'bg-emerald-50 text-emerald-700'],
  rejected: ['Đã từ chối', 'bg-rose-50 text-rose-700'],
  cancelled: ['Người mua đã huỷ', 'bg-ink/5 text-ink-mute'],
};

export default function PayDecision({ token, initial, p, buyer }: { token: string; initial: 'approved' | 'rejected'; p: P; buyer: { name: string; email: string } }) {
  const [busy, start] = useTransition();
  const [res, setRes] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);
  const [status, setStatus] = useState(p.status);
  const open = status === 'pending' || status === 'claimed';
  const act = (d: 'approved' | 'rejected') => start(async () => {
    const r = await decidePurchaseByToken(token, d);
    if (r.ok) {
      setStatus(d);
      setRes({ tone: 'good', t: d === 'approved' ? `Đã kích hoạt “${r.pack}” và gửi email báo cho ${buyer.name}.` : `Đã từ chối và gửi email hướng dẫn liên hệ cho ${buyer.name}.` });
    } else setRes({ tone: 'bad', t: r.error });
  });
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">Xác nhận thanh toán</h1>
        <span className={clsx('chip', ST[status]?.[1])}>{ST[status]?.[0]}</span>
      </div>
      <dl className="divide-y divide-brand-50 rounded-2xl bg-white/70 px-4 ring-1 ring-brand-100">
        {[
          ['Người mua', `${buyer.name} · ${buyer.email}`],
          ['Gói', `${p.pack} (+${p.points} điểm${p.premiumDays ? `, Premium ${p.premiumDays} ngày` : ''})`],
          ['Số tiền', `${p.price.toLocaleString('vi-VN')}đ`],
          ['Nội dung CK', p.ref],
          ['Báo chuyển lúc', p.claimedAt ? new Date(p.claimedAt).toLocaleString('vi-VN') : '—'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="text-ink-mute">{k}</dt><dd className={clsx('text-right font-semibold', k === 'Nội dung CK' && 'font-mono text-brand-700')}>{v}</dd></div>
        ))}
      </dl>
      {open ? (
        <>
          <p className="text-sm text-ink-soft">Mở app ngân hàng, tìm giao dịch <b>{p.price.toLocaleString('vi-VN')}đ</b> có nội dung <b className="font-mono">{p.ref}</b>.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button disabled={busy} onClick={() => act('approved')} className={clsx('btn py-3.5 text-white', initial === 'approved' ? 'bg-emerald-500 ring-4 ring-emerald-200 hover:bg-emerald-600' : 'bg-emerald-500 hover:bg-emerald-600')}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Đã nhận tiền – Kích hoạt
            </button>
            <button disabled={busy} onClick={() => act('rejected')} className={clsx('btn-danger py-3.5', initial === 'rejected' && 'ring-4 ring-rose-200')}>
              <XCircle className="h-4 w-4" /> Chưa nhận được
            </button>
          </div>
        </>
      ) : null}
      {res && <Alert tone={res.tone}>{res.t}</Alert>}
      <Link href="/quan-tri/thanh-toan" className="block text-center text-sm font-semibold text-brand-600 hover:underline">Xem tất cả thanh toán →</Link>
    </div>
  );
}
