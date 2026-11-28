'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { Scale, CreditCard, Flag, Users, Check, X, Search, Loader2 } from 'lucide-react';
import { resolveDispute, adminPurchase, adminSurvey, adminUser } from '@/app/actions';
import { Alert, Avatar } from './ui';

type D = { id: string; token: string; survey: string; surveyId: string; respondent: string; owner: string; reason: string; text: string; seconds: number; at: number; ownerRate: number };
type P = { id: string; user: string; email: string; pack: string; points: number; price: number; ref: string; at: number };
type S = { id: string; title: string; owner: string; status: string; url: string; reports: { who: string; reason: string; at: number }[] };
type U = { id: string; name: string; email: string; school: string; hue: number; points: number; rep: number; role: string; approved: number; rejected: number; banned: boolean; locked: boolean; premium: boolean; createdAt: number; flags: string[]; twins: string[] };

export default function AdminPanel({ disputes, purchases, surveys, users, meId }: { disputes: D[]; purchases: P[]; surveys: S[]; users: U[]; meId: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<'disputes' | 'purchases' | 'surveys' | 'users'>(disputes.length ? 'disputes' : purchases.length ? 'purchases' : surveys.length ? 'surveys' : 'users');
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; t: string } | null>(null);
  const [q, setQ] = useState('');
  const [onlyFlag, setOnlyFlag] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pts, setPts] = useState<Record<string, number>>({});

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { tone: 'good', t: ok } : { tone: 'bad', t: (r as { error: string }).error });
    if (r.ok) router.refresh();
  });

  const ul = useMemo(() => users.filter((u) => (!onlyFlag || u.flags.length) && (u.name + u.email + u.school).toLowerCase().includes(q.toLowerCase())), [users, q, onlyFlag]);

  const tabs = [
    { k: 'disputes', l: 'Khiếu nại', n: disputes.length, icon: Scale },
    { k: 'purchases', l: 'Thanh toán', n: purchases.length, icon: CreditCard },
    { k: 'surveys', l: 'Báo cáo', n: surveys.length, icon: Flag },
    { k: 'users', l: 'Người dùng', n: users.filter((u) => u.flags.length).length, icon: Users },
  ] as const;

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tabs.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={clsx('card flex items-center gap-3 p-4 text-left transition', tab === t.k && 'ring-2 ring-brand-500')}>
            <t.icon className="h-6 w-6 text-brand-600" />
            <span className="flex-1 font-semibold">{t.l}</span>
            {t.n > 0 && <span className="grid h-7 min-w-7 place-items-center rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-2 text-xs font-bold text-white">{t.n}</span>}
          </button>
        ))}
      </div>
      {msg && <div className="mb-4"><Alert tone={msg.tone}>{msg.t}</Alert></div>}

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {tab === 'disputes' && (disputes.length === 0 ? <Empty t="Không có khiếu nại nào đang chờ." /> : disputes.map((d) => (
          <div key={d.id} className="card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-bold">{d.respondent} khiếu nại phiếu <span className="font-mono">{d.token}</span></p>
              <span className="text-xs text-ink-mute">{new Date(d.at).toLocaleString('vi-VN')}</span>
            </div>
            <p className="text-sm text-ink-soft">Khảo sát <Link href={`/quan-ly/${d.surveyId}`} className="font-semibold text-brand-600 underline">{d.survey}</Link> của {d.owner} (tỉ lệ duyệt {d.ownerRate}%) · thời gian làm {Math.floor(d.seconds / 60)}p{d.seconds % 60}s</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-rose-50 p-3 text-sm"><b>Chủ form loại vì:</b> {d.reason}</div>
              <div className="rounded-2xl bg-brand-50 p-3 text-sm"><b>Người điền giải thích:</b> {d.text}</div>
            </div>
            <input value={notes[d.id] ?? ''} onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })} className="input mt-3" placeholder="Ghi chú gửi người khiếu nại (tuỳ chọn)" />
            <div className="mt-3 flex gap-2">
              <button disabled={busy} onClick={() => act(() => resolveDispute(d.id, 'overturned', notes[d.id] ?? ''), 'Đã đảo quyết định, người điền được cộng điểm.')} className="btn bg-emerald-500 text-white"><Check className="h-4 w-4" /> Chấp nhận khiếu nại</button>
              <button disabled={busy} onClick={() => act(() => resolveDispute(d.id, 'upheld', notes[d.id] ?? ''), 'Đã giữ nguyên quyết định.')} className="btn-danger"><X className="h-4 w-4" /> Giữ nguyên</button>
            </div>
          </div>
        )))}

        {tab === 'purchases' && <Link href="/quan-tri/thanh-toan" className="btn-soft">Mở trang quản trị thanh toán đầy đủ →</Link>}
        {tab === 'purchases' && (purchases.length === 0 ? <Empty t="Không có ai đang chờ duyệt chuyển khoản." /> : purchases.map((p) => (
          <div key={p.id} className="card flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex-1">
              <p className="font-bold">{p.pack} · {p.price.toLocaleString('vi-VN')}đ</p>
              <p className="text-sm text-ink-soft">{p.user} ({p.email}) · mã <b className="font-mono">{p.ref}</b> · {new Date(p.at).toLocaleString('vi-VN')}</p>
            </div>
            <button disabled={busy} onClick={() => act(() => adminPurchase(p.id, 'approved'), 'Đã kích hoạt gói.')} className="btn bg-emerald-500 text-white"><Check className="h-4 w-4" /> Đã nhận tiền, kích hoạt</button>
            <button disabled={busy} onClick={() => act(() => adminPurchase(p.id, 'rejected'), 'Đã từ chối.')} className="btn-danger">Từ chối</button>
          </div>
        )))}

        {tab === 'surveys' && (surveys.length === 0 ? <Empty t="Không có khảo sát bị báo cáo." /> : surveys.map((s) => (
          <div key={s.id} className="card">
            <div className="flex flex-wrap items-center gap-2"><b>{s.title}</b><span className="chip bg-rose-50 text-rose-700">{s.status === 'hidden' ? 'Đang ẩn' : 'Có báo cáo'}</span></div>
            <p className="text-sm text-ink-soft">của {s.owner} · <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all text-brand-600 underline">{s.url}</a></p>
            <ul className="mt-2 space-y-1 text-sm">{s.reports.map((r, i) => <li key={i}>🚩 <b>{r.who}</b>: {r.reason}</li>)}</ul>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.status === 'hidden' && <button disabled={busy} onClick={() => act(() => adminSurvey(s.id, 'restore'), 'Đã khôi phục.')} className="btn-soft">Khôi phục (báo cáo sai)</button>}
              {s.status !== 'hidden' && <button disabled={busy} onClick={() => act(() => adminSurvey(s.id, 'hide'), 'Đã ẩn.')} className="btn-soft">Ẩn tạm</button>}
              <button disabled={busy} onClick={() => act(() => adminSurvey(s.id, 'delete'), 'Đã gỡ khảo sát.')} className="btn-danger">Gỡ vĩnh viễn</button>
            </div>
          </div>
        )))}

        {tab === 'users' && (
          <div className="card p-0">
            <div className="flex flex-col gap-2 border-b border-brand-100 p-4 sm:flex-row">
              <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" /><input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-9" placeholder="Tìm tên, email, trường…" /></div>
              <button onClick={() => setOnlyFlag((v) => !v)} className={clsx('btn', onlyFlag ? 'bg-rose-500 text-white' : 'btn-soft')}>Chỉ tài khoản đáng ngờ</button>
            </div>
            <div className="divide-y divide-brand-50">
              {ul.map((u) => (
                <div key={u.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                  <div className="flex flex-1 items-center gap-3">
                    <Avatar name={u.name} hue={u.hue} size={40} />
                    <div>
                      <p className="font-semibold">{u.name} {u.role === 'admin' && <span className="chip bg-brand-600 text-white">admin</span>} {u.premium && <span className="chip bg-amber-100 text-amber-700">premium</span>}</p>
                      <p className="text-xs text-ink-mute">{u.email} · {u.school} · {u.points}đ · uy tín {u.rep} · {u.approved}✓ {u.rejected}✗</p>
                      {u.flags.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{u.flags.map((f) => <span key={f} className="chip bg-rose-50 text-rose-700">{f}</span>)}</div>}
                      {u.twins.length > 0 && <p className="mt-1 text-xs text-rose-600">Cùng thiết bị: {u.twins.join(', ')}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input type="number" value={pts[u.id] ?? ''} onChange={(e) => setPts({ ...pts, [u.id]: Number(e.target.value) })} className="input w-20 py-1.5" placeholder="±đ" />
                    <button disabled={busy} onClick={() => act(() => adminUser(u.id, 'points', pts[u.id]), 'Đã điều chỉnh điểm.')} className="btn-soft px-3 py-1.5">Điểm</button>
                    <button disabled={busy} onClick={() => act(() => adminUser(u.id, 'premium', 30), 'Đã tặng Premium 30 ngày.')} className="btn-soft px-3 py-1.5">+Premium</button>
                    {u.locked ? <button disabled={busy} onClick={() => act(() => adminUser(u.id, 'unlock'), 'Đã mở khoá.')} className="btn-soft px-3 py-1.5">Mở khoá</button>
                      : <button disabled={busy || u.id === meId} onClick={() => act(() => adminUser(u.id, 'lock', 3, 'Admin khoá do nghi gian lận'), 'Đã khoá 3 ngày.')} className="btn-soft px-3 py-1.5">Khoá 3 ngày</button>}
                    {u.banned ? <button disabled={busy} onClick={() => act(() => adminUser(u.id, 'unban'), 'Đã gỡ đình chỉ.')} className="btn-soft px-3 py-1.5">Gỡ đình chỉ</button>
                      : <button disabled={busy || u.id === meId} onClick={() => act(() => adminUser(u.id, 'ban', 0, 'Vi phạm quy định cộng đồng'), 'Đã đình chỉ.')} className="btn-danger px-3 py-1.5">Đình chỉ</button>}
                    {u.id !== meId && <button disabled={busy} onClick={() => act(() => adminUser(u.id, 'makeAdmin'), 'Đã đổi quyền.')} className="btn-soft px-3 py-1.5">{u.role === 'admin' ? 'Bỏ admin' : 'Cấp admin'}</button>}
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

function Empty({ t }: { t: string }) {
  return <div className="card py-12 text-center text-ink-mute">✨ {t}</div>;
}
