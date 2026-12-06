'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Copy, ExternalLink, Loader2, Play, Check, Flag, PartyPopper, XCircle, Hourglass, Lock, Clock, Timer, LogOut, Mail, RefreshCw, Scale, Sprout } from 'lucide-react';
import clsx from 'clsx';
import { startResponse, submitResponse, cancelResponse, reportSurvey, openDispute, resendVerifyEmail, answerScreen } from '@/app/actions';
import { Alert } from './ui';

type State =
  | { kind: 'guest' }
  | { kind: 'owner' }
  | { kind: 'closed' }
  | { kind: 'verify' }
  | { kind: 'blocked'; reason: string }
  | { kind: 'ready' }
  | { kind: 'screen'; question: string; options: string[] }
  | { kind: 'started'; responseId: string; token: string; link: string; startedAt: number; attemptsLeft: number; check: { question: string; options: string[] } | null; minSeconds: number; maxSeconds: number; synced: boolean }
  | { kind: 'done'; responseId: string; status: string; reason?: string; reward: number; token: string; dispute: string | null; canDispute: boolean };

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
const mins = (sec: number) => (sec >= 120 ? `${Math.round(sec / 60)} phút` : `${sec} giây`);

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

export default function FillFlow({ surveyId, state, reward, estMinutes, minSeconds, maxSeconds, synced, redeemAfter }: {
  surveyId: string; state: State; reward: number; estMinutes: number; minSeconds: number; maxSeconds: number; synced: boolean; redeemAfter: number;
}) {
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
  const [confirm, setConfirm] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [disputeText, setDisputeText] = useState('');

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
        <p className="mt-1 text-sm text-ink-soft">Mất khoảng {estMinutes} phút. Đăng nhập để bắt đầu.</p>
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
  if (state.kind === 'verify')
    return (
      <div className={box}>
        <Mail className="h-8 w-8 text-amber-500" />
        <h3 className="mt-2 text-xl font-bold">Xác nhận email để bắt đầu</h3>
        <p className="mt-1 text-sm text-ink-soft">Để chống tài khoản rác, bạn cần bấm “Xác nhận email” trong thư chúng tôi đã gửi (xem cả mục Spam / Quảng cáo).</p>
        {msg && <div className="mt-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
        <button disabled={pending} onClick={() => run(async () => { const r = await resendVerifyEmail(); setMsg(r.ok ? { tone: 'good', text: 'Đã gửi lại email xác nhận.' } : { tone: 'bad', text: r.error }); })} className="btn-primary mt-4 w-full">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Gửi lại email xác nhận
        </button>
      </div>
    );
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
    const bad = state.status === 'rejected' || state.status === 'auto_rejected';
    return (
      <div className={box}>
        {celebrate && <Confetti />}
        <m.icon className={clsx('h-10 w-10', m.c)} />
        <h3 className="mt-2 text-xl font-bold">{m.t}</h3>
        {msg && <div className="mt-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
        {state.reason && !msg && <p className="mt-1 text-sm text-ink-soft">Lý do: {state.reason}</p>}
        <p className="mt-3 text-xs text-ink-mute">Mã theo dõi của bạn: <b>{state.token}</b></p>
        {bad && (
          <div className="mt-4 flex gap-2 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <Sprout className="mt-0.5 h-4 w-4 shrink-0" />
            <span><b>Chuộc lỗi:</b> điền {redeemAfter} phiếu hợp lệ liên tiếp sẽ tự gỡ 1 cảnh cáo, uy tín cũng tăng lại +1 mỗi phiếu.</span>
          </div>
        )}
        {state.canDispute && (
          <div className="mt-4 space-y-2 rounded-2xl border border-brand-100 bg-white/70 p-3">
            <p className="flex items-center gap-1.5 text-sm font-bold"><Scale className="h-4 w-4 text-brand-600" /> Cho rằng bị loại oan? Khiếu nại ngay</p>
            <textarea value={disputeText} onChange={(e) => setDisputeText(e.target.value)} rows={3} className="input" placeholder="Giải thích vì sao bạn đã điền nghiêm túc (ít nhất 20 ký tự)…" />
            <button disabled={pending || disputeText.trim().length < 20} onClick={() => run(async () => { const r = await openDispute(state.responseId, disputeText); setMsg(r.ok ? { tone: 'good', text: 'Đã gửi khiếu nại, admin sẽ xem xét và báo kết quả qua thông báo.' } : { tone: 'bad', text: r.error }); if (r.ok) router.refresh(); })} className="btn-primary w-full">
              {pending && <Loader2 className="h-4 w-4 animate-spin" />} Gửi khiếu nại
            </button>
          </div>
        )}
        {state.dispute && <p className="mt-3 text-sm font-semibold text-brand-700">⚖️ Khiếu nại: {{ open: 'admin đang xem xét', upheld: 'giữ nguyên quyết định', overturned: 'thành công, đã cộng điểm' }[state.dispute]}</p>}
        {state.status === 'auto_rejected' && <p className="mt-2 text-xs text-ink-mute">Phiếu bị hệ thống loại dựa trên dữ liệu khách quan (thời gian, mã, câu kiểm tra) nên không khiếu nại được.</p>}
        <Link href="/khao-sat" className="btn-primary mt-4 w-full">Điền khảo sát tiếp theo</Link>
      </div>
    );
  }

  if (state.kind === 'screen')
    return (
      <div className={box}>
        <span className="chip bg-ink text-white">Bước 1 · Sàng lọc đối tượng</span>
        <h3 className="mt-3 text-xl font-bold">{state.question}</h3>
        <p className="mt-1 text-sm text-ink-soft">Nhóm nghiên cứu chỉ cần một nhóm người cụ thể. Trả lời trung thực, chỉ được chọn 1 lần và không đổi được.</p>
        <div className="mt-4 space-y-2">
          {state.options.map((o, i) => (
            <button key={i} type="button" onClick={() => setAns(i)} className={clsx('w-full rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition', ans === i ? 'border-ink bg-brand-500 text-white shadow-sticker' : 'border-ink/20 bg-white hover:border-ink')}>{o}</button>
          ))}
        </div>
        {err && <div className="mt-3"><Alert>{err}</Alert></div>}
        <button disabled={pending || ans === null} onClick={() => run(async () => {
          const r = await answerScreen(surveyId, ans!);
          if (!r.ok) return setErr(r.error);
          setAns(null);
          router.refresh();
        })} className="btn-primary mt-4 w-full py-3.5">{pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Xác nhận câu trả lời</button>
      </div>
    );

  if (state.kind === 'ready')
    return (
      <div className={box}>
        <h3 className="text-xl font-bold">Sẵn sàng giúp một tay?</h3>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-brand-50 p-2.5"><Clock className="mx-auto h-4 w-4 text-brand-600" /><p className="mt-1 text-xs text-ink-mute">Dự kiến</p><p className="font-bold">~{estMinutes} phút</p></div>
          <div className="rounded-2xl bg-amber-50 p-2.5"><Timer className="mx-auto h-4 w-4 text-amber-600" /><p className="mt-1 text-xs text-ink-mute">Tối thiểu</p><p className="font-bold">{mins(minSeconds)}</p></div>
          <div className="rounded-2xl bg-rose-50 p-2.5"><Hourglass className="mx-auto h-4 w-4 text-rose-500" /><p className="mt-1 text-xs text-ink-mute">Tối đa</p><p className="font-bold">{mins(maxSeconds)}</p></div>
        </div>
        {synced && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">🔗 Form này đồng bộ tự động: hệ thống biết chính xác lúc bạn bấm Gửi trên Google Form.</p>}
        {err && <div className="mt-3"><Alert>{err}</Alert></div>}
        <AnimatePresence mode="wait">
          {!confirm ? (
            <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button onClick={() => setConfirm(true)} className="btn-primary shine mt-5 w-full py-4 text-base">
                <Play className="h-5 w-5" fill="currentColor" /> Bắt đầu làm khảo sát
              </button>
              <p className="mt-2 text-center text-xs text-ink-mute">Chưa tính giờ cho tới khi bạn xác nhận ở bước sau.</p>
            </motion.div>
          ) : (
            <motion.div key="b" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl border-2 border-brand-200 bg-white/80 p-4">
              <p className="font-bold">Bạn có khoảng {estMinutes} phút rảnh?</p>
              <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
                {[
                  'Bấm “Bắt đầu tính giờ” sẽ mở Google Form ở tab mới',
                  `Nộp sớm hơn ${mins(minSeconds)} sẽ bị coi là điền bừa`,
                  `Quá ${mins(maxSeconds)} phiên tự huỷ (uy tín −1)`,
                  'Cuối form có mã hoàn thành, quay lại đây nhập',
                  'Bấm nhầm? Huỷ phiên ngay, không bị phạt',
                ].map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{x}</li>)}
              </ul>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={() => setConfirm(false)} className="btn-soft">Để sau</button>
                <button
                  disabled={pending}
                  onClick={() => {
                    // mở tab ngay trong cử chỉ click để không bị chặn popup
                    const w = window.open('about:blank', '_blank');
                    run(async () => {
                      const r = await startResponse(surveyId);
                      if (!r.ok) { w?.close(); setConfirm(false); return setErr(r.error); }
                      if (w) { w.opener = null; w.location.href = r.link; }
                      router.refresh();
                    });
                  }}
                  className="btn-primary"
                >
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" fill="currentColor" />} Bắt đầu tính giờ
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
  const left = state.maxSeconds - elapsed;
  return (
    <div className={box}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold">Đang làm khảo sát</h3>
        <span className={clsx('chip font-mono text-sm', ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>⏱ {fmt(elapsed)}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
        <div className={clsx('h-full rounded-full transition-all', left < 120 ? 'bg-rose-500' : 'bg-brand-500')} style={{ width: `${Math.min(100, (elapsed / state.maxSeconds) * 100)}%` }} />
      </div>
      <p className={clsx('mt-1 text-right text-xs', left < 120 ? 'font-semibold text-rose-600' : 'text-ink-mute')}>{left > 0 ? `Còn ${fmt(left)} trước khi phiên tự huỷ` : 'Đã quá thời gian tối đa'}</p>

      <div className="mt-3 rounded-2xl bg-brand-500 p-4 text-white">
        <p className="text-xs uppercase tracking-wider text-white/80">Mã theo dõi của bạn</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-mono text-2xl font-extrabold tracking-wider">{state.token}</span>
          <button onClick={() => { navigator.clipboard.writeText(state.token); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-xl bg-white/20 p-2 hover:bg-white/30" aria-label="Sao chép mã">
            {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          </button>
        </div>
        <p className="mt-1 text-xs text-white/80">Nếu form có ô “Mã SurveySpark”, mã đã được điền sẵn. Đừng xoá nó nhé.</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={state.link} target="_blank" rel="noopener noreferrer" className="btn-ghost"><ExternalLink className="h-4 w-4" /> Mở lại form</a>
        <button onClick={() => setConfirmCancel((v) => !v)} className="btn border-2 border-rose-200 bg-white text-rose-600 hover:bg-rose-50"><LogOut className="h-4 w-4" /> Thoát / Huỷ</button>
      </div>
      <AnimatePresence>
        {confirmCancel && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-800">
              <p>Huỷ phiên này? Không bị trừ điểm hay uy tín nếu bạn <b>chưa</b> nộp form. Bạn được làm lại khảo sát này 1 lần.</p>
              <div className="mt-2 flex gap-2">
                <button disabled={pending} onClick={() => run(async () => { const r = await cancelResponse(state.responseId); if (!r.ok) setErr(r.error); else router.refresh(); })} className="btn bg-rose-500 px-4 py-2 text-white">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Huỷ phiên</button>
                <button onClick={() => setConfirmCancel(false)} className="btn-soft px-4 py-2">Tiếp tục làm</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 space-y-4 border-t border-brand-100 pt-5">
        {state.synced && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">🔗 Form đồng bộ tự động: sau khi bấm Gửi trên Google Form, hệ thống sẽ tự ghi nhận (vài giây).</p>}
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
      </div>
      {celebrate && <Confetti />}
    </div>
  );
}
