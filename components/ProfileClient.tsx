'use client';

import { useActionState, useEffect, useState, useTransition, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { Coins, Crown, ShieldAlert, GraduationCap, Scale, Loader2, Pencil, CheckCircle2, XCircle, Hourglass, BadgeCheck, MailCheck, Mail } from 'lucide-react';
import { updateProfile, openDispute, resendVerifyEmail } from '@/app/actions';
import { Alert, Avatar, CountUp, RepBar, Reveal } from './ui';
import DataRights from './DataRights';
import { YEARS, REGIONS } from '@/lib/rules';
import { SCHOOLS, MAJORS } from '@/lib/vn-data';
import type { Strike, Tx } from '@/lib/types';

type U = {
  name: string; email: string; school: string; major: string; year: string; region: string; yearLabel: string; regionLabel: string; hue: number; consentAt?: number;
  points: number; reputation: number; tier: { name: string; color: string; emoji: string }; approved: number; rejected: number;
  locked: number | null; premiumUntil: number | null; strikes: Strike[]; recentStrikes: number; createdAt: number; eduEmail: boolean;
  verified: boolean; welcomePending: boolean; mailOn: boolean;
  refCode: string; invited: number; invitedRewarded: number; redeemProgress: number;
};
type R = { id: string; title: string; surveyId: string; token: string; status: string; reward: number; submittedAt: number; reviewedAt: number | null; reason: string | null; dispute: { status: string; note: string | null } | null; canDispute: boolean };

const ST: Record<string, [typeof CheckCircle2, string, string]> = {
  pending: [Hourglass, 'Chờ duyệt', 'text-amber-600'],
  approved: [CheckCircle2, 'Đã nhận điểm', 'text-emerald-600'],
  rejected: [XCircle, 'Chủ form loại', 'text-rose-600'],
  auto_rejected: [XCircle, 'Hệ thống loại', 'text-rose-600'],
};

export default function ProfileClient({ user: u, responses, txs, strikesToLock, rules }: { user: U; responses: R[]; txs: Tx[]; strikesToLock: number; rules: { redeemAfter: number; referralReward: number; referralNeed: number } }) {
  const [refCopied, setRefCopied] = useState(false);
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [state, action, saving] = useActionState(updateProfile, null);
  const [tab, setTab] = useState<'history' | 'wallet' | 'strikes'>('history');
  const [disputeFor, setDisputeFor] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <Reveal>
          <div className="card relative overflow-hidden">
            <div className={clsx('absolute inset-x-0 top-0 h-28 border-b-2 border-ink', u.tier.color)} />
            <div className="relative pt-12">
              <Avatar name={u.name} hue={u.hue} size={88} />
              <h1 className="mt-3 flex items-center gap-2 text-2xl font-extrabold">{u.name} {u.eduEmail && <span title="Email trường học"><BadgeCheck className="h-6 w-6 text-brand-500" /></span>}</h1>
              <p className="flex items-center gap-1.5 text-sm text-ink-mute">{u.email} {u.verified && <span title="Email đã xác nhận"><MailCheck className="h-4 w-4 text-emerald-500" /></span>}</p>
              {u.mailOn && !u.verified && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  <p className="flex items-center gap-1.5 font-semibold"><Mail className="h-4 w-4" /> Email chưa được xác nhận</p>
                  <p className="mt-0.5 text-xs">Mở hộp thư (kể cả mục Spam / Quảng cáo) và bấm “Xác nhận email”{u.welcomePending ? ' để nhận điểm chào mừng' : ''}.</p>
                  <button disabled={busy} onClick={() => start(async () => { const x = await resendVerifyEmail(); setMsg(x.ok ? { tone: 'good', t: `Đã gửi lại email tới ${u.email}.` } : { tone: 'bad', t: x.error }); })} className="btn mt-2 bg-white px-3 py-1.5 text-xs text-amber-800 ring-1 ring-ink hover:bg-amber-100">
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />} Gửi lại email
                  </button>
                  {msg && <p className={clsx('mt-2 text-xs font-semibold', msg.tone === 'good' ? 'text-emerald-700' : 'text-rose-600')}>{msg.t}</p>}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="chip bg-white text-ink ring-1 ring-brand-100">{u.tier.emoji} {u.tier.name}</span>
                {u.premiumUntil && <span className="chip bg-ink text-white"><Crown className="h-3 w-3" /> Premium tới {new Date(u.premiumUntil).toLocaleDateString('vi-VN')}</span>}
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft"><GraduationCap className="h-4 w-4" /> {u.school} · {u.major} · {u.yearLabel} · {u.regionLabel}</p>

              <div className="mt-6">
                <div className="mb-1.5 flex justify-between text-sm"><b>Điểm uy tín</b><b>{u.reputation}/100</b></div>
                <RepBar value={u.reputation} />
                <p className="mt-1.5 text-xs text-ink-mute">+1 mỗi phiếu được duyệt, −5 khi bị hệ thống loại, −10 khi bị chủ form loại. Dưới 30 bị khoá 7 ngày.</p>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-amber-50 p-3"><Coins className="mx-auto h-5 w-5 text-amber-500" /><p className="text-xl font-extrabold"><CountUp value={u.points} /></p><p className="text-xs text-ink-mute">điểm</p></div>
                <div className="rounded-2xl bg-emerald-50 p-3"><CheckCircle2 className="mx-auto h-5 w-5 text-emerald-500" /><p className="text-xl font-extrabold"><CountUp value={u.approved} /></p><p className="text-xs text-ink-mute">hợp lệ</p></div>
                <div className="rounded-2xl bg-rose-50 p-3"><ShieldAlert className="mx-auto h-5 w-5 text-rose-500" /><p className="text-xl font-extrabold">{u.recentStrikes}/{strikesToLock}</p><p className="text-xs text-ink-mute">cảnh cáo</p></div>
              </div>
              {u.locked && <div className="mt-4"><Alert>Đang bị khoá nhận điểm tới {new Date(u.locked).toLocaleString('vi-VN')}.</Alert></div>}

              <button onClick={() => setEdit((v) => !v)} className="btn-soft mt-5 w-full"><Pencil className="h-4 w-4" /> Sửa hồ sơ</button>
              <AnimatePresence>
                {edit && (
                  <motion.form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-3 overflow-hidden pt-4">
                    <input name="name" defaultValue={u.name} className="input" />
                    <input name="school" list="pf-truong" defaultValue={u.school} className="input" />
                    <datalist id="pf-truong">{SCHOOLS.map((s) => <option key={s} value={s} />)}</datalist>
                    <input name="major" list="pf-nganh" defaultValue={u.major} className="input" />
                    <datalist id="pf-nganh">{MAJORS.map((s) => <option key={s} value={s} />)}</datalist>
                    <div className="grid grid-cols-2 gap-2">
                      <select name="year" defaultValue={u.year} className="input">{YEARS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}</select>
                      <select name="region" defaultValue={u.region} className="input">{REGIONS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}</select>
                    </div>
                    <p className="text-xs text-ink-mute">Giới tính và năm sinh không thể thay đổi để tránh khai gian để lọt bộ lọc.</p>
                    {state && !state.ok && <Alert>{state.error}</Alert>}
                    {state?.ok && <Alert tone="good">Đã lưu.</Alert>}
                    <button disabled={saving} className="btn-primary w-full">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Lưu</button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="card mt-6">
            <p className="flex items-center gap-2 font-bold">🤝 Mời bạn bè, nhận điểm</p>
            <p className="mt-1 text-sm text-ink-soft">Bạn được <b>+{rules.referralReward} điểm</b> cho mỗi người đăng ký bằng link của bạn, sau khi họ xác nhận email và có {rules.referralNeed} phiếu hợp lệ (chống mời tài khoản ảo).</p>
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-brand-50 p-2 pl-3">
              <span className="flex-1 truncate font-mono text-xs text-brand-800">{origin}/dang-ky?ref={u.refCode}</span>
              <button onClick={() => { navigator.clipboard.writeText(`${origin}/dang-ky?ref=${u.refCode}`); setRefCopied(true); setTimeout(() => setRefCopied(false), 1500); }} className="btn-primary px-3 py-1.5 text-xs">{refCopied ? 'Đã chép' : 'Chép link'}</button>
            </div>
            <p className="mt-2 text-xs text-ink-mute">Đã mời {u.invited} người · {u.invitedRewarded} người đã đủ điều kiện thưởng</p>
          </div>
          <DataRights consentAt={u.consentAt} />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="card p-0">
            <div className="flex gap-1 border-b border-brand-100 p-3">
              {([['history', 'Phiếu đã điền'], ['wallet', 'Lịch sử điểm'], ['strikes', `Cảnh cáo (${u.strikes.length})`]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} className="relative rounded-full px-4 py-2 text-sm font-semibold">
                  {tab === k && <motion.span layoutId="ptab" className="absolute inset-0 rounded-full bg-brand-600" />}
                  <span className={clsx('relative', tab === k ? 'text-white' : 'text-ink-soft')}>{l}</span>
                </button>
              ))}
            </div>
            {msg && <div className="p-4 pb-0"><Alert tone={msg.tone}>{msg.t}</Alert></div>}
            <div className="max-h-[680px] overflow-y-auto p-4">
              {tab === 'history' && (
                <div className="space-y-3">
                  {responses.length === 0 && <p className="py-10 text-center text-ink-mute">Bạn chưa điền khảo sát nào. <Link href="/khao-sat" className="font-semibold text-brand-600">Bắt đầu thôi →</Link></p>}
                  {responses.map((r) => {
                    const [Icon, label, c] = ST[r.status] ?? ST.pending;
                    return (
                      <div key={r.id} className="rounded-2xl bg-white/70 p-4 ring-1 ring-brand-100">
                        <div className="flex items-start gap-3">
                          <Icon className={clsx('mt-0.5 h-5 w-5 shrink-0', c)} />
                          <div className="flex-1">
                            <Link href={`/khao-sat/${r.surveyId}`} className="font-semibold hover:text-brand-600">{r.title}</Link>
                            <p className="text-xs text-ink-mute">{r.token} · {new Date(r.submittedAt).toLocaleString('vi-VN')}</p>
                            {r.reason && <p className="mt-1 text-sm text-rose-600">Lý do: {r.reason}</p>}
                            {r.dispute && <p className="mt-1 text-sm font-semibold text-brand-700">⚖️ Khiếu nại: {{ open: 'đang được admin xem xét', upheld: 'không được chấp nhận', overturned: 'thành công' }[r.dispute.status]}{r.dispute.note ? ` (${r.dispute.note})` : ''}</p>}
                          </div>
                          <span className={clsx('text-sm font-bold', c)}>{r.status === 'approved' ? `+${r.reward}` : label}</span>
                        </div>
                        {r.canDispute && (
                          disputeFor === r.id ? (
                            <div className="mt-3 space-y-2">
                              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="input" placeholder="Giải thích vì sao bạn cho rằng phiếu bị loại oan (ít nhất 20 ký tự)…" />
                              <div className="flex gap-2">
                                <button disabled={busy} onClick={() => start(async () => { const x = await openDispute(r.id, text); setMsg(x.ok ? { tone: 'good', t: 'Đã gửi khiếu nại tới admin.' } : { tone: 'bad', t: x.error }); if (x.ok) { setDisputeFor(null); setText(''); router.refresh(); } })} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin" />} Gửi khiếu nại</button>
                                <button onClick={() => setDisputeFor(null)} className="btn-soft">Huỷ</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => setDisputeFor(r.id)} className="btn-soft mt-3"><Scale className="h-4 w-4" /> Khiếu nại</button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {tab === 'wallet' && (
                <div className="divide-y divide-brand-50">
                  {txs.length === 0 && <p className="py-10 text-center text-ink-mute">Chưa có giao dịch.</p>}
                  {txs.map((t) => (
                    <div key={t.id} className="flex items-center justify-between py-3 text-sm">
                      <div><p className="font-medium">{t.note}</p><p className="text-xs text-ink-mute">{new Date(t.at).toLocaleString('vi-VN')}</p></div>
                      <span className={clsx('font-extrabold', t.amount >= 0 ? 'text-emerald-600' : 'text-rose-500')}>{t.amount > 0 ? '+' : ''}{t.amount}</span>
                    </div>
                  ))}
                </div>
              )}
              {tab === 'strikes' && (
                <div className="space-y-3">
                  <Alert tone="info">{strikesToLock} cảnh cáo trong 30 ngày sẽ bị khoá nhận điểm 3 ngày. Bị khoá 3 lần sẽ bị đình chỉ tài khoản. Cảnh cáo được gỡ khi khiếu nại thành công hoặc khi chuộc lỗi.</Alert>
                  {u.recentStrikes > 0 && (
                    <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
                      <p className="font-bold">🌱 Chuộc lỗi: {u.redeemProgress}/{rules.redeemAfter} phiếu hợp lệ liên tiếp</p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(u.redeemProgress / rules.redeemAfter) * 100}%` }} /></div>
                      <p className="mt-1 text-xs">Đủ {rules.redeemAfter} phiếu được duyệt liên tiếp sẽ tự gỡ 1 cảnh cáo. Bị loại thêm sẽ đếm lại từ đầu.</p>
                    </div>
                  )}
                  {u.strikes.length === 0 && <p className="py-8 text-center text-ink-mute">Tuyệt vời, bạn chưa có cảnh cáo nào 🌟</p>}
                  {u.strikes.map((s, i) => (
                    <div key={i} className={clsx('rounded-2xl p-4 text-sm ring-1', s.revoked ? 'bg-ink/5 text-ink-mute line-through ring-transparent' : 'bg-rose-50/70 ring-rose-100')}>
                      <p>{s.reason}</p>
                      <p className="text-xs text-ink-mute">{new Date(s.at).toLocaleString('vi-VN')}{s.revoked && ' · đã gỡ'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
