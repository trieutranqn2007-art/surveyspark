'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Copy, ExternalLink, Loader2, Play, Check, Flag, PartyPopper, XCircle, Hourglass, Lock } from 'lucide-react';
import clsx from 'clsx';
import { startResponse, submitResponse, cancelResponse, reportSurvey } from '@/app/actions';
import { Alert } from './ui';

type State =
  | { kind: 'guest' }
  | { kind: 'owner' }
  | { kind: 'closed' }
  | { kind: 'blocked'; reason: string }
  | { kind: 'ready' }
  | { kind: 'started'; responseId: string; token: string; link: string; startedAt: number; attemptsLeft: number; check: { question: string; options: string[] } | null; minSeconds: number }
  | { kind: 'done'; status: string; reason?: string; reward: number; token: string };

function fmt(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function Confetti() {
  const bits = Array.from({ length: 36 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-2.5 w-1.5 rounded-sm"
          style={{ left: '50%', top: '40%', background: ['#7B61FF', '#E455C5', '#FCD34D', '#34D399', '#60A5FA'][i % 5] }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: (Math.random() - 0.5) * 420, y: Math.random() * 320 - 220, rotate: Math.random() * 720, opacity: 0 }}
          transition={{ duration: 1.6 + Math.random(), ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

export default function FillFlow({ surveyId, state, reward, estMinutes }: { surveyId: string; state: State; reward: number; estMinutes: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad' | 'warn'; text: string } | null>(null);
  const [code, setCode] = useState('');
  const [ans, setAns] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (state.kind !== 'started') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [state.kind]);

  const run = (fn: () => Promise<void>) => start(async () => { setErr(null); await fn(); });

  const box = 'card relative overflow-hidden';

  if (state.kind === 'guest')
    return (
      <div className={box}>
        <h3 className="text-xl font-bold">Điền form này để nhận +{reward} điểm</h3>
        <p className="mt-1 text-sm text-ink-soft">Đăng nhập để bắt đầu. Hệ thống sẽ bấm giờ và cấp mã theo dõi riêng cho bạn.</p>
        <div className="mt-5 flex gap-3">
          <Link href={`/dang-nhap?next=/khao-sat/${surveyId}`} className="btn-ghost flex-1">Đăng nhập</Link>
          <Link href="/dang-ky" className="btn-primary flex-1">Đăng ký</Link>
        </div>
      </div>
    );
  if (state.kind === 'owner')
    return (
      <div className={box}>
        <h3 className="text-xl font-bold">Đây là khảo sát của bạn</h3>
        <p className="mt-1 text-sm text-ink-soft">Bạn không thể tự điền để lấy điểm. Hãy vào trang quản lý để duyệt phiếu.</p>
        <Link href={`/quan-ly/${surveyId}`} className="btn-primary mt-5 w-full">Quản lý & duyệt phiếu</Link>
      </div>
    );
  if (state.kind === 'closed')
    return <div className={box}><h3 className="text-xl font-bold">Khảo sát đã ngừng nhận phiếu</h3><Link href="/khao-sat" className="btn-soft mt-4">Tìm khảo sát khác</Link></div>;
  if (state.kind === 'blocked')
    return (
      <div className={box}>
        <Lock className="h-8 w-8 text-ink-mute" />
        <h3 className="mt-2 text-xl font-bold">Bạn chưa thể điền form này</h3>
        <p className="mt-1 text-sm text-ink-soft">{state.reason}</p>
        <Link href="/khao-sat" className="btn-soft mt-4">Tìm khảo sát khác</Link>
      </div>
    );
  if (state.kind === 'done') {
    const map: Record<string, { icon: typeof Check; t: string; c: string }> = {
      pending: { icon: Hourglass, t: `+${reward} điểm đang chờ duyệt`, c: 'text-amber-500' },
      approved: { icon: PartyPopper, t: `Đã nhận +${reward} điểm`, c: 'text-emerald-500' },
      rejected: { icon: XCircle, t: 'Phiếu bị chủ form loại', c: 'text-rose-500' },
      auto_rejected: { icon: XCircle, t: 'Phiếu bị hệ thống loại', c: 'text-rose-500' },
    };
    const m = map[state.status] ?? map.pending;
    return (
      <div className={box}>
        {celebrate && <Confetti />}
        <m.icon className={clsx('h-10 w-10', m.c)} />
        <h3 className="mt-2 text-xl font-bold">{m.t}</h3>
        {msg && <div className="mt-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
        {state.reason && !msg && <p className="mt-1 text-sm text-ink-soft">Lý do: {state.reason}</p>}
        <p className="mt-3 text-xs text-ink-mute">Mã theo dõi của bạn: <b>{state.token}</b></p>
        {state.status === 'rejected' && <Link href="/ho-so" className="btn-soft mt-4">Khiếu nại trong hồ sơ</Link>}
        <Link href="/khao-sat" className="btn-primary mt-4 w-full">Điền khảo sát tiếp theo</Link>
      </div>
    );
  }

  if (state.kind === 'ready')
    return (
      <div className={box}>
        <h3 className="text-xl font-bold">Sẵn sàng giúp một tay?</h3>
        <ul className="mt-3 space-y-2 text-sm text-ink-soft">
          {['Hệ thống bấm giờ từ lúc bạn bấm Bắt đầu', 'Bạn nhận một mã theo dõi riêng, gắn sẵn vào form', 'Cuối form có mã hoàn thành, nhập lại vào đây', 'Có thể có 1 câu hỏi kiểm tra bạn đã đọc kỹ chưa'].map((x) => (
            <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{x}</li>
          ))}
        </ul>
        {err && <div className="mt-3"><Alert>{err}</Alert></div>}
        <button
          disabled={pending}
          onClick={() => {
            // mở tab ngay trong cử chỉ click để không bị chặn popup
            const w = window.open('about:blank', '_blank');
            run(async () => {
              const r = await startResponse(surveyId);
              if (!r.ok) { w?.close(); return setErr(r.error); }
              if (w) { w.opener = null; w.location.href = r.link; }
              router.refresh();
            });
          }}
          className="btn-primary shine mt-5 w-full py-4 text-base"
        >
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" fill="currentColor" />} Bắt đầu (~{estMinutes} phút)
        </button>
        <button onClick={() => setReportOpen((v) => !v)} className="mt-3 flex w-full items-center justify-center gap-1.5 text-xs text-ink-mute hover:text-rose-500"><Flag className="h-3.5 w-3.5" /> Báo cáo khảo sát này</button>
        <AnimatePresence>
          {reportOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-3 grid gap-2">
                {['Link lừa đảo / thu thập mật khẩu', 'Hỏi thông tin nhạy cảm (CCCD, tài khoản ngân hàng…)', 'Nội dung không phù hợp', 'Không phải khảo sát nghiên cứu (quảng cáo, spam)', 'Mã hoàn thành không có trong form'].map((r) => (
                  <button key={r} onClick={() => run(async () => { const x = await reportSurvey(surveyId, r); setReportOpen(false); setMsg(x.ok ? { tone: 'good', text: 'Cảm ơn bạn, báo cáo đã được ghi nhận.' } : { tone: 'bad', text: x.error }); })} className="rounded-xl bg-rose-50 px-3 py-2 text-left text-xs text-rose-700 hover:bg-rose-100">{r}</button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {msg && <div className="mt-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
      </div>
    );

  // started
  const elapsed = Math.max(0, Math.floor((now - state.startedAt) / 1000));
  const ready = elapsed >= state.minSeconds;
  return (
    <div className={box}>
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">Đang làm khảo sát</h3>
        <span className={clsx('chip font-mono text-sm', ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>⏱ {fmt(elapsed)}</span>
      </div>
      <div className="mt-4 rounded-2xl bg-gradient-to-r from-brand-600 to-pink-500 p-4 text-white">
        <p className="text-xs uppercase tracking-wider text-white/80">Mã theo dõi của bạn</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-mono text-2xl font-extrabold tracking-wider">{state.token}</span>
          <button onClick={() => { navigator.clipboard.writeText(state.token); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-xl bg-white/20 p-2 hover:bg-white/30" aria-label="Sao chép mã">
            {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          </button>
        </div>
        <p className="mt-1 text-xs text-white/80">Nếu form có ô “Mã SurveySpark”, mã đã được điền sẵn. Đừng xoá nó nhé.</p>
      </div>
      <a href={state.link} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4 w-full"><ExternalLink className="h-4 w-4" /> Mở lại form</a>

      <div className="mt-5 space-y-4 border-t border-brand-100 pt-5">
        <div>
          <label className="label">Mã hoàn thành (ở trang cuối form)</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} className="input font-mono uppercase" placeholder="VD: SPARK2026" />
          <p className="mt-1 text-xs text-ink-mute">Còn {state.attemptsLeft} lần thử</p>
        </div>
        {state.check && (
          <div>
            <label className="label">🧠 Câu hỏi kiểm tra: {state.check.question}</label>
            <div className="grid gap-2">
              {state.check.options.map((o, i) => (
                <button key={i} type="button" onClick={() => setAns(i)} className={clsx('rounded-2xl border px-4 py-2.5 text-left text-sm transition', ans === i ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-100 bg-white/70 hover:border-brand-300')}>
                  {o}
                </button>
              ))}
            </div>
          </div>
        )}
        {!ready && <Alert tone="warn">Nộp trước {fmt(state.minSeconds)} sẽ bị coi là điền quá nhanh và bị loại. Hãy đọc kỹ từng câu nhé.</Alert>}
        {err && <Alert>{err}</Alert>}
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <button
          disabled={pending || !code || (!!state.check && ans === null)}
          onClick={() => run(async () => {
            const r = await submitResponse(state.responseId, code, ans);
            if (!r.ok) return setErr(r.error);
            setMsg({ tone: r.status === 'pending' ? 'good' : r.status === 'retry' ? 'warn' : 'bad', text: r.message });
            if (r.status === 'pending') setCelebrate(true);
            if (r.status !== 'retry') setTimeout(() => router.refresh(), r.status === 'pending' ? 1800 : 2500);
            else router.refresh();
          })}
          className="btn-primary w-full py-3.5"
        >
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Xác nhận đã hoàn thành
        </button>
        <button disabled={pending} onClick={() => run(async () => { const r = await cancelResponse(state.responseId); if (!r.ok) setErr(r.error); else router.refresh(); })} className="w-full text-center text-xs text-ink-mute hover:text-rose-500">
          Huỷ phiên (không bị phạt nếu bạn chưa nộp form)
        </button>
      </div>
      {celebrate && <Confetti />}
    </div>
  );
}
