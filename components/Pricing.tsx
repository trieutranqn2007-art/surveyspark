'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { Check, Crown, Rocket, Zap, Loader2, Sparkles } from 'lucide-react';
import { requestPurchase } from '@/app/actions';
import { Alert, Tilt } from './ui';

type Pack = { name: string; points: number; premiumDays: number; price: number };

export default function Pricing({ packs, loggedIn, premiumUntil, pending }: { packs: Record<string, Pack>; loggedIn: boolean; premiumUntil: number | null; pending: { pack: string; ref: string; price: number } | null }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);
  const plans = [
    { key: null, name: 'Miễn phí', price: 0, icon: Sparkles, grad: 'from-sky-400 to-brand-500', feats: ['Điền khảo sát để nhận điểm', 'Đăng 3 khảo sát cùng lúc', 'Lọc theo giới tính, năm học, khu vực', 'Chống gian lận 7 lớp', 'Máy quét chọn lụi + xuất báo cáo'] },
    { key: 'deadline-100', ...packs['deadline-100'], icon: Zap, grad: 'from-amber-400 to-orange-500', feats: ['+100 điểm vào ví ngay', 'Đủ cho ~20 phiếu 5 phút', 'Dùng khi sát hạn nộp bài'] },
    { key: 'premium', ...packs['premium'], icon: Crown, grad: 'from-brand-600 to-pink-500', hot: true, feats: ['+50 điểm mỗi tháng', 'Lọc theo trường và ngành', 'Đăng 10 khảo sát cùng lúc', 'Đẩy tin nổi bật miễn phí', 'Huy hiệu Premium'] },
    { key: 'deadline-300', ...packs['deadline-300'], icon: Rocket, grad: 'from-pink-500 to-rose-500', feats: ['+300 điểm vào ví ngay', 'Đủ cho ~60 phiếu 5 phút', 'Tiết kiệm 20% so với gói 100'] },
  ];
  return (
    <>
      {premiumUntil && <div className="mb-6"><Alert tone="good">💜 Bạn đang dùng Premium tới {new Date(premiumUntil).toLocaleDateString('vi-VN')}.</Alert></div>}
      {pending && <div className="mb-6"><Alert tone="info">Yêu cầu “{pending.pack}” (mã <b>{pending.ref}</b>, {pending.price.toLocaleString('vi-VN')}đ) đang chờ admin xác nhận. Ghi mã này trong nội dung chuyển khoản để được kích hoạt nhanh.</Alert></div>}
      {msg && <div className="mb-6"><Alert tone={msg.tone}>{msg.t}</Alert></div>}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p, i) => (
          <motion.div key={p.name} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.6 }}>
            <Tilt className={clsx('relative flex h-full flex-col rounded-[2rem] p-6', 'hot' in p && p.hot ? 'bg-gradient-to-b from-ink to-brand-800 text-white shadow-glow' : 'glass')}>
              {'hot' in p && p.hot && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-3 py-1 text-xs font-bold text-white">Phổ biến nhất</span>}
              <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${p.grad} text-white`}><p.icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-bold">{p.name}</h3>
              <p className="mt-1 text-3xl font-extrabold">{p.price ? `${p.price.toLocaleString('vi-VN')}đ` : '0đ'}<span className={clsx('text-sm font-normal', 'hot' in p && p.hot ? 'text-white/60' : 'text-ink-mute')}>{p.key === 'premium' ? ' /tháng' : p.price ? ' /gói' : ''}</span></p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {p.feats.map((f) => <li key={f} className="flex gap-2"><Check className={clsx('mt-0.5 h-4 w-4 shrink-0', 'hot' in p && p.hot ? 'text-pink-300' : 'text-emerald-500')} />{f}</li>)}
              </ul>
              {p.key ? (
                loggedIn ? (
                  <button disabled={busy || !!pending} onClick={() => start(async () => { const r = await requestPurchase(p.key as never); setMsg(r.ok ? { tone: 'good', t: `Đã tạo yêu cầu, mã ${r.ref}. Admin sẽ xác nhận và kích hoạt cho bạn.` } : { tone: 'bad', t: r.error }); router.refresh(); })} className={clsx('mt-6 w-full', 'hot' in p && p.hot ? 'btn bg-white text-brand-700 hover:-translate-y-0.5' : 'btn-primary')}>
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Chọn gói
                  </button>
                ) : <Link href="/dang-ky" className="btn-primary mt-6 w-full">Đăng ký để mua</Link>
              ) : <Link href="/khao-sat" className="btn-ghost mt-6 w-full">Bắt đầu tích điểm</Link>}
            </Tilt>
          </motion.div>
        ))}
      </div>
      <div className="card mt-10 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-bold">Gói cho khoa / trường (B2B)</h3>
          <p className="mt-1 text-sm text-ink-soft">Khoa mua Premium cho cả lớp làm NCKH, có bảng theo dõi tiến độ thu phiếu của từng nhóm. Liên hệ admin để được báo giá.</p>
        </div>
        <div className="text-sm text-ink-soft">
          <h3 className="text-lg font-bold text-ink">Thanh toán hoạt động thế nào?</h3>
          <p className="mt-1">Sau khi chọn gói, bạn nhận một mã yêu cầu. Chuyển khoản kèm mã đó theo hướng dẫn của admin, admin xác nhận thì điểm / Premium được kích hoạt ngay. Bản demo hiện chưa nối cổng thanh toán tự động.</p>
        </div>
      </div>
    </>
  );
}
