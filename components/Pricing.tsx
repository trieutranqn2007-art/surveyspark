'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { Check, Crown, Rocket, Zap, Loader2, Sparkles, X, Copy, Phone, QrCode, CheckCircle2, Clock, Coins, ShieldCheck } from 'lucide-react';
import { requestPurchase, claimPaid, cancelPurchase, redeemPremium, type PayInfo } from '@/app/actions';
import { Alert, Tilt } from './ui';

type Pack = { name: string; points: number; premiumDays: number; price: number };
type Hist = { id: string; pack: string; ref: string; price: number; status: string; at: number };

const HS: Record<string, [string, string]> = {
  claimed: ['Đang kiểm tra', 'text-amber-600'], approved: ['Đã kích hoạt', 'text-emerald-600'], rejected: ['Chưa xác nhận', 'text-rose-600'], cancelled: ['Đã huỷ', 'text-ink-mute'],
};

function CopyRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-ink-mute">{label}</span>
      <button type="button" onClick={() => { navigator.clipboard?.writeText(value); setOk(true); setTimeout(() => setOk(false), 1400); }} className={clsx('flex items-center gap-1.5 rounded-lg px-2 py-1 text-right text-sm font-bold hover:bg-brand-50', mono && 'font-mono text-brand-700')}>
        {value} {ok ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-ink-mute" />}
      </button>
    </div>
  );
}

function PayModal({ pay, onClose, onDone }: { pay: PayInfo; onClose: () => void; onDone: () => void }) {
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(pay.status === 'claimed');
  const [qrErr, setQrErr] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-ink/50 p-4" onClick={onClose}>
      <motion.div initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.96 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} onClick={(e) => e.stopPropagation()} className="relative my-8 w-full max-w-md rounded-[2rem] bg-white p-6 shadow-2xl ring-1 ring-brand-100">
        <button onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 hover:bg-brand-50" aria-label="Đóng"><X className="h-5 w-5" /></button>
        {!claimed ? (
          <>
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-700"><QrCode className="h-4 w-4" /> Thanh toán chuyển khoản</p>
            <h3 className="mt-1 text-xl font-extrabold">{pay.pack}</h3>
            <p className="text-3xl font-extrabold text-brand-700">{pay.price.toLocaleString('vi-VN')}đ</p>
            <div className="mx-auto mt-4 w-60 overflow-hidden rounded-2xl bg-white p-2 ring-1 ring-brand-100">
              {!qrErr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pay.qr} alt={`Mã VietQR chuyển ${pay.price} đồng, nội dung ${pay.ref}`} className="h-auto w-full" onError={() => setQrErr(true)} />
              ) : (
                <p className="p-6 text-center text-sm text-ink-soft">Không tải được mã QR. Hãy chuyển khoản thủ công theo thông tin bên dưới.</p>
              )}
            </div>
            <p className="mt-2 text-center text-xs text-ink-mute">VietQR · Napas 247 — quét bằng app ngân hàng bất kỳ, MoMo hoặc ZaloPay. Số tiền và nội dung đã điền sẵn.</p>
            <div className="mt-4 divide-y divide-brand-50 rounded-2xl bg-white/80 px-4 ring-1 ring-brand-100">
              <CopyRow label="Ngân hàng" value={pay.bank.bankName} />
              <CopyRow label="Số tài khoản" value={pay.bank.account} mono />
              <CopyRow label="Chủ tài khoản" value={pay.bank.holder} />
              <CopyRow label="Số tiền" value={String(pay.price)} mono />
              <CopyRow label="Nội dung (bắt buộc)" value={pay.ref} mono />
            </div>
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">⚠️ Ghi đúng nội dung <b className="font-mono">{pay.ref}</b> để shop đối chiếu được giao dịch của bạn.</p>
            {err && <div className="mt-3"><Alert>{err}</Alert></div>}
            <button disabled={busy} onClick={() => start(async () => { const r = await claimPaid(pay.id); if (r.ok) { setClaimed(true); onDone(); } else setErr(r.error); })} className="btn-primary mt-4 w-full py-3.5 text-base">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />} Tôi đã chuyển khoản
            </button>
            <button disabled={busy} onClick={() => start(async () => { const r = await cancelPurchase(pay.id); if (r.ok) { onDone(); onClose(); } else setErr(r.error); })} className="mt-2 w-full py-2 text-sm font-semibold text-ink-mute hover:text-rose-600">
              Huỷ giao dịch
            </button>
          </>
        ) : (
          <div className="py-4 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}><Clock className="mx-auto h-14 w-14 text-amber-500" /></motion.div>
            <h3 className="mt-3 text-xl font-extrabold">Đã ghi nhận chuyển khoản!</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">Shop sẽ kiểm tra lại và <b className="text-ink">gửi email xác nhận sớm nhất có thể</b> cho bạn. Gói sẽ được kích hoạt ngay sau khi xác nhận.</p>
            <div className="mt-4 rounded-2xl bg-brand-50 p-3 text-sm">
              <p>Mã giao dịch: <b className="font-mono text-brand-700">{pay.ref}</b></p>
              <a href="tel:0816133458" className="mt-1 inline-flex items-center gap-1.5 font-semibold text-brand-700"><Phone className="h-4 w-4" /> Hỗ trợ: 0816 133 458 (Zalo)</a>
            </div>
            {err && <div className="mt-3"><Alert>{err}</Alert></div>}
            <button onClick={onClose} className="btn-primary mt-5 w-full">Đã hiểu</button>
            <button disabled={busy} onClick={() => start(async () => { const r = await cancelPurchase(pay.id); if (r.ok) { onDone(); onClose(); } else setErr(r.error); })} className="mt-2 w-full py-2 text-xs text-ink-mute hover:text-rose-600">Huỷ yêu cầu (nếu bạn bấm nhầm)</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default function Pricing({ packs, loggedIn, points, premiumUntil, open, history, redeem }: { packs: Record<string, Pack>; loggedIn: boolean; points: number; premiumUntil: number | null; open: PayInfo | null; history: Hist[]; redeem: { days: number; cost: number } }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);
  const [pay, setPay] = useState<PayInfo | null>(null);
  const plans = [
    { key: null, name: 'Miễn phí', price: 0, icon: Sparkles, grad: 'from-sky-400 to-brand-500', feats: ['Điền khảo sát để nhận điểm', 'Đăng 3 khảo sát cùng lúc', 'Lọc theo giới tính, năm học, khu vực', '20 phiếu điền mỗi ngày', 'Máy quét chọn lụi + xuất báo cáo'] },
    { key: 'deadline-100', ...packs['deadline-100'], icon: Zap, grad: 'from-amber-400 to-orange-500', feats: ['+100 điểm vào ví', 'Đủ cho ~20 phiếu 5 phút', 'Dùng khi sát hạn nộp bài'] },
    { key: 'premium', ...packs['premium'], icon: Crown, grad: 'from-brand-600 to-pink-500', hot: true, feats: ['+50 điểm', 'Lọc theo trường và ngành', 'Đăng 10 khảo sát cùng lúc', 'Điền 40 phiếu mỗi ngày', 'Đẩy tin nổi bật miễn phí', 'Huy hiệu Premium'] },
    { key: 'deadline-300', ...packs['deadline-300'], icon: Rocket, grad: 'from-pink-500 to-rose-500', feats: ['+300 điểm vào ví', 'Đủ cho ~60 phiếu 5 phút', 'Tiết kiệm 20% so với gói 100'] },
  ];
  const choose = (key: string) => start(async () => {
    setMsg(null);
    const r = await requestPurchase(key as never);
    if (r.ok) { setPay(r.pay); router.refresh(); } else setMsg({ tone: 'bad', t: r.error });
  });
  return (
    <>
      {premiumUntil && <div className="mb-6"><Alert tone="good">👑 Bạn đang dùng Premium tới {new Date(premiumUntil).toLocaleDateString('vi-VN')}.</Alert></div>}
      {open && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800 sm:flex-row sm:items-center">
          <span className="flex-1">{open.status === 'claimed' ? <>⏳ Bạn đã báo chuyển khoản cho <b>{open.pack}</b> (mã <b className="font-mono">{open.ref}</b>). Shop đang kiểm tra và sẽ gửi email xác nhận sớm nhất.</> : <>Bạn có giao dịch <b>{open.pack}</b> ({open.price.toLocaleString('vi-VN')}đ) chưa hoàn tất.</>}</span>
          <button onClick={() => setPay(open)} className="btn-soft bg-white">{open.status === 'claimed' ? 'Xem chi tiết' : 'Tiếp tục thanh toán'}</button>
        </div>
      )}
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
                  <button disabled={busy || open?.status === 'claimed'} onClick={() => choose(p.key!)} className={clsx('mt-6 w-full', 'hot' in p && p.hot ? 'btn bg-white text-brand-700 hover:-translate-y-0.5' : 'btn-primary')}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />} Thanh toán QR
                  </button>
                ) : <Link href="/dang-ky" className="btn-primary mt-6 w-full">Đăng ký để mua</Link>
              ) : <Link href="/khao-sat" className="btn-ghost mt-6 w-full">Bắt đầu tích điểm</Link>}
            </Tilt>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="card flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white"><Coins className="h-7 w-7" /></span>
          <div className="flex-1">
            <h3 className="text-lg font-bold">Dư điểm? Đổi lấy Premium</h3>
            <p className="text-sm text-ink-soft"><b>{redeem.cost} điểm</b> = <b>{redeem.days} ngày Premium</b>. Bạn đang có <b className="text-amber-600">{points}</b> điểm. Điểm dư cũng dùng được để đẩy tin khảo sát lên đầu.</p>
          </div>
          <button disabled={!loggedIn || busy || points < redeem.cost} onClick={() => start(async () => { const r = await redeemPremium(); setMsg(r.ok ? { tone: 'good', t: `Đã đổi ${redeem.cost} điểm lấy ${redeem.days} ngày Premium 👑` } : { tone: 'bad', t: r.error }); router.refresh(); })} className="btn-primary shrink-0">
            <Crown className="h-4 w-4" /> Đổi ngay
          </button>
        </div>
        <div className="card text-sm text-ink-soft">
          <h3 className="flex items-center gap-2 text-lg font-bold text-ink"><ShieldCheck className="h-5 w-5 text-emerald-500" /> Thanh toán thế nào?</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Chọn gói → quét mã VietQR (số tiền, nội dung điền sẵn).</li>
            <li>Bấm <b>“Tôi đã chuyển khoản”</b>.</li>
            <li>Shop kiểm tra và gửi email xác nhận, gói được kích hoạt ngay.</li>
          </ol>
          <a href="tel:0816133458" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-brand-700"><Phone className="h-4 w-4" /> Hỗ trợ: 0816 133 458 (Zalo)</a>
        </div>
      </div>

      {history.length > 0 && (
        <div className="card mt-6">
          <h3 className="font-bold">Lịch sử giao dịch</h3>
          <div className="mt-2 divide-y divide-brand-50 text-sm">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2.5">
                <span><b>{h.pack}</b> · <span className="font-mono text-ink-mute">{h.ref}</span> · {new Date(h.at).toLocaleDateString('vi-VN')}</span>
                <span className={clsx('font-semibold', HS[h.status]?.[1])}>{HS[h.status]?.[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card mt-6">
        <h3 className="text-lg font-bold">Gói cho khoa / trường (B2B)</h3>
        <p className="mt-1 text-sm text-ink-soft">Khoa mua Premium cho cả lớp làm NCKH, có bảng theo dõi tiến độ thu phiếu của từng nhóm. Liên hệ 0816 133 458 để được báo giá.</p>
      </div>

      <AnimatePresence>{pay && <PayModal key={pay.id} pay={pay} onClose={() => setPay(null)} onDone={() => router.refresh()} />}</AnimatePresence>
    </>
  );
}
