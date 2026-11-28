'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import {
  ArrowLeft, Check, X, Pause, Play, Flame, Download, Upload, ScanSearch, Eye, EyeOff, Plus, Loader2, AlertTriangle, ExternalLink, Timer,
} from 'lucide-react';
import { reviewResponses, setSurveyStatus, boostSurvey, raiseTarget } from '@/app/actions';
import { REJECT_REASONS } from '@/lib/rules';
import { parseCSV, scan } from '@/lib/csv';
import { Alert, Avatar, CountUp } from './ui';
import SyncSetup from './SyncSetup';

type Row = { id: string; token: string; status: string; seconds: number | null; submittedAt: number | null; startedAt: number; reason: string | null; dispute: string | null; formSynced: boolean; name: string; hue: number; rep: number; school: string; year: string };
type S = { id: string; title: string; status: string; target: number; reward: number; minSeconds: number; estMinutes: number; completionCode: string; trackingEntryId: string | null; url: string; boostedUntil: number; hiddenReason: string | null; createdAt: number; hasCheck: boolean; synced: boolean; unmatched: number };

const ST: Record<string, [string, string]> = {
  started: ['Đang làm', 'bg-sky-50 text-sky-700'],
  pending: ['Chờ duyệt', 'bg-amber-50 text-amber-700'],
  approved: ['Hợp lệ', 'bg-emerald-50 text-emerald-700'],
  rejected: ['Bạn đã loại', 'bg-rose-50 text-rose-700'],
  auto_rejected: ['Hệ thống loại', 'bg-rose-50 text-rose-700'],
};

export default function ReviewPanel({ survey: s, counts, rows, points, premium }: { survey: S; counts: { approved: number; pending: number; started: number; rejected: number; auto: number }; rows: Row[]; points: number; premium: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>(counts.pending ? 'pending' : 'all');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState(REJECT_REASONS[0]);
  const [custom, setCustom] = useState('');
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [csv, setCsv] = useState<string[][] | null>(null);
  const [tokenCol, setTokenCol] = useState(-1);
  const [attnCol, setAttnCol] = useState<number | null>(null);
  const [attnVal, setAttnVal] = useState('');
  const [flags, setFlags] = useState<Map<string, string[]> | null>(null);
  const [scanInfo, setScanInfo] = useState<string | null>(null);
  const [addN, setAddN] = useState(50);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => rows.filter((r) => tab === 'all' || (tab === 'rejected' ? r.status === 'rejected' || r.status === 'auto_rejected' : r.status === tab)), [rows, tab]);
  const pendingIds = rows.filter((r) => r.status === 'pending').map((r) => r.id);
  const pct = Math.min(100, Math.round((counts.approved / s.target) * 100));
  const boosted = s.boostedUntil > Date.now();

  const act = (fn: () => Promise<{ ok: boolean; error?: string } & Record<string, unknown>>, ok: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { tone: 'good', text: ok } : { tone: 'bad', text: (r as { error: string }).error });
      if (r.ok) { setSel(new Set()); router.refresh(); }
    });

  const toggle = (id: string) => setSel((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  function onFile(f: File) {
    f.text().then((t) => {
      const rows = parseCSV(t);
      if (rows.length < 2) return setScanInfo('File không có dữ liệu.');
      setCsv(rows);
      const header = rows[0];
      let tc = -1;
      for (let c = 0; c < header.length; c++) if (rows.slice(1).some((r) => /^SS-[A-Z0-9]{6}$/i.test((r[c] ?? '').trim()))) { tc = c; break; }
      setTokenCol(tc);
      setAttnCol(null);
      setFlags(null);
      setScanInfo(null);
    });
  }

  function runScan() {
    if (!csv) return;
    const res = scan(csv, { tokenCol, attnCol, attnValue: attnVal });
    const m = new Map<string, string[]>();
    const tokensInFile = new Set(res.rows.map((r) => r.token).filter(Boolean) as string[]);
    for (const r of res.rows) if (r.token && r.flags.length) m.set(r.token, r.flags.map((f) => `Dòng ${r.row}: ${f}`));
    let missing = 0;
    if (tokenCol >= 0) {
      for (const row of rows) {
        if (row.status === 'pending' && !tokensInFile.has(row.token)) {
          m.set(row.token, [...(m.get(row.token) ?? []), 'Không tìm thấy mã này trong dữ liệu form (có thể chưa thực sự nộp)']);
          missing++;
        }
      }
    }
    const flaggedRows = res.rows.filter((r) => r.flags.length).length;
    const orphan = tokenCol >= 0 ? res.rows.filter((r) => r.token && !rows.some((x) => x.token === r.token)).length : 0;
    setFlags(m);
    setScanInfo(`Đã quét ${res.total} dòng, ${res.scaleCols} câu dạng thang đo. ${flaggedRows} dòng bị gắn cờ, ${missing} phiếu chờ duyệt không có trong dữ liệu${orphan ? `, ${orphan} dòng không đến từ SurveySpark` : ''}.`);
    const flaggedPending = rows.filter((r) => r.status === 'pending' && m.has(r.token)).map((r) => r.id);
    setSel(new Set(flaggedPending));
    setTab('pending');
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      <Link href="/quan-ly" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Khảo sát của tôi</Link>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
          <div className="flex flex-wrap items-center gap-2">
            <span className={clsx('chip', { active: 'bg-emerald-50 text-emerald-700', paused: 'bg-amber-50 text-amber-700', closed: 'bg-ink/5 text-ink-mute', hidden: 'bg-rose-50 text-rose-700' }[s.status])}>
              {{ active: 'Đang nhận phiếu', paused: 'Tạm dừng', closed: 'Đã đóng', hidden: 'Bị ẩn' }[s.status]}
            </span>
            {boosted && <span className="chip bg-gradient-to-r from-amber-400 to-pink-500 text-white"><Flame className="h-3 w-3" /> Đang nổi bật</span>}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold md:text-3xl">{s.title}</h1>
          {s.hiddenReason && <p className="mt-2 text-sm text-rose-600">{s.hiddenReason}</p>}
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-sm"><b>{counts.approved}/{s.target} phiếu hợp lệ</b><span>{pct}%</span></div>
            <div className="h-3 overflow-hidden rounded-full bg-brand-100"><motion.div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-pink-500" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2 }} /></div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['Hợp lệ', counts.approved, 'text-emerald-600'],
              ['Chờ duyệt', counts.pending, 'text-amber-600'],
              ['Đang làm', counts.started, 'text-sky-600'],
              ['Bạn loại', counts.rejected, 'text-rose-600'],
              ['Hệ thống chặn', counts.auto, 'text-rose-600'],
            ].map(([l, v, c]) => (
              <div key={l as string} className="rounded-2xl bg-white/70 p-3 text-center ring-1 ring-brand-100">
                <p className={clsx('text-2xl font-extrabold', c as string)}><CountUp value={v as number} /></p>
                <p className="text-xs text-ink-mute">{l}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card space-y-3">
          <div className="flex items-center justify-between rounded-2xl bg-white/70 p-3 ring-1 ring-brand-100">
            <div>
              <p className="text-xs text-ink-mute">Mã hoàn thành</p>
              <p className="font-mono font-bold">{showCode ? s.completionCode : '••••••••'}</p>
            </div>
            <button onClick={() => setShowCode((v) => !v)} className="rounded-xl p-2 hover:bg-brand-50">{showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
          <p className="text-xs text-ink-mute">{s.reward} điểm/phiếu · tối thiểu {s.minSeconds}s · {s.hasCheck ? 'có' : 'không có'} câu kiểm tra · {s.trackingEntryId ? `mã theo dõi gắn vào entry.${s.trackingEntryId}` : 'chưa gắn mã theo dõi'} · ví còn {points} điểm</p>
          <div className="grid grid-cols-2 gap-2">
            {s.status === 'active' && <button disabled={busy} onClick={() => act(() => setSurveyStatus(s.id, 'paused'), 'Đã tạm dừng.')} className="btn-soft"><Pause className="h-4 w-4" /> Tạm dừng</button>}
            {(s.status === 'paused' || s.status === 'closed') && <button disabled={busy} onClick={() => act(() => setSurveyStatus(s.id, 'active'), 'Đã mở lại.')} className="btn-soft"><Play className="h-4 w-4" /> Mở lại</button>}
            {s.status !== 'closed' && s.status !== 'hidden' && <button disabled={busy} onClick={() => act(() => setSurveyStatus(s.id, 'closed'), 'Đã đóng khảo sát.')} className="btn-soft">Đóng</button>}
            <button disabled={busy || boosted || s.status !== 'active'} onClick={() => act(() => boostSurvey(s.id), 'Đã đẩy lên đầu 24 giờ!')} className="btn bg-gradient-to-r from-amber-400 to-pink-500 text-white">
              <Flame className="h-4 w-4" /> Đẩy tin {premium ? '(miễn phí)' : '(20đ)'}
            </button>
            <a href={`/api/export/${s.id}`} className="btn-soft"><Download className="h-4 w-4" /> Xuất báo cáo</a>
            <Link href={`/khao-sat/${s.id}`} className="btn-soft"><ExternalLink className="h-4 w-4" /> Trang công khai</Link>
          </div>
          <div className="flex gap-2">
            <input type="number" min={5} max={500} value={addN} onChange={(e) => setAddN(Number(e.target.value))} className="input py-2" />
            <button disabled={busy} onClick={() => act(() => raiseTarget(s.id, addN), `Đã thêm ${addN} phiếu mục tiêu.`)} className="btn-soft shrink-0"><Plus className="h-4 w-4" /> Thêm mục tiêu</button>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>{msg && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5"><Alert tone={msg.tone}>{msg.text}</Alert></motion.div>}</AnimatePresence>

      <SyncSetup surveyId={s.id} connected={s.synced} unmatched={s.unmatched} hasTracking={!!s.trackingEntryId} />

      {/* Scanner */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-6 overflow-hidden rounded-[2rem] bg-gradient-to-r from-ink to-brand-800 text-white">
        <button onClick={() => setScanOpen((v) => !v)} className="flex w-full items-center gap-4 p-6 text-left">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><ScanSearch className="h-6 w-6 text-pink-300" /></span>
          <span className="flex-1">
            <b className="block text-lg">Máy quét chất lượng dữ liệu</b>
            <span className="text-sm text-white/70">Tải file kết quả từ Google Sheets (Tệp → Tải xuống → .csv) để phát hiện phiếu chọn lụi, trùng lặp, sai câu kiểm tra, hoặc khai điền mà không nộp.</span>
          </span>
          <span className="btn bg-white/10 text-white">{scanOpen ? 'Thu gọn' : 'Mở'}</span>
        </button>
        <AnimatePresence>
          {scanOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="space-y-4 border-t border-white/10 p-6">
                <p className="text-xs text-white/60">File chỉ được đọc ngay trên trình duyệt của bạn, không tải lên máy chủ.</p>
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
                <button onClick={() => fileRef.current?.click()} className="btn bg-white text-brand-700"><Upload className="h-4 w-4" /> Chọn file .csv</button>
                {csv && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-sm text-white/80">Cột chứa mã theo dõi</label>
                      <select value={tokenCol} onChange={(e) => setTokenCol(Number(e.target.value))} className="input text-ink">
                        <option value={-1}>(Không có)</option>
                        {csv[0].map((h, i) => <option key={i} value={i}>{h.slice(0, 60) || `Cột ${i + 1}`}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-white/80">Cột câu kiểm tra chú ý (tuỳ chọn)</label>
                      <select value={attnCol ?? -1} onChange={(e) => setAttnCol(Number(e.target.value) < 0 ? null : Number(e.target.value))} className="input text-ink">
                        <option value={-1}>(Không có)</option>
                        {csv[0].map((h, i) => <option key={i} value={i}>{h.slice(0, 60) || `Cột ${i + 1}`}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-white/80">Đáp án đúng của câu đó</label>
                      <input value={attnVal} onChange={(e) => setAttnVal(e.target.value)} disabled={attnCol == null} className="input text-ink" placeholder="VD: Đồng ý" />
                    </div>
                    <button onClick={runScan} className="btn-primary md:col-span-3"><ScanSearch className="h-4 w-4" /> Quét {csv.length - 1} dòng</button>
                  </div>
                )}
                {scanInfo && <p className="rounded-2xl bg-white/10 p-4 text-sm">{scanInfo} {sel.size > 0 && <b>Đã tự chọn {sel.size} phiếu bị gắn cờ bên dưới để bạn xem xét.</b>}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Table */}
      <div className="card mt-6 p-0">
        <div className="flex flex-col gap-3 border-b border-brand-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-1 overflow-x-auto">
            {([['pending', `Chờ duyệt (${counts.pending})`], ['approved', `Hợp lệ (${counts.approved})`], ['rejected', `Bị loại (${counts.rejected + counts.auto})`], ['all', 'Tất cả']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className="relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold">
                {tab === k && <motion.span layoutId="rtab" className="absolute inset-0 rounded-full bg-brand-600" />}
                <span className={clsx('relative', tab === k ? 'text-white' : 'text-ink-soft')}>{l}</span>
              </button>
            ))}
          </div>
          {tab === 'pending' && pendingIds.length > 0 && (
            <button disabled={busy} onClick={() => act(() => reviewResponses(pendingIds, 'approve'), `Đã duyệt ${pendingIds.length} phiếu.`)} className="btn-soft">
              <Check className="h-4 w-4" /> Duyệt tất cả {pendingIds.length} phiếu
            </button>
          )}
        </div>

        <AnimatePresence>
          {sel.size > 0 && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-brand-100 bg-brand-50/70">
              <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <b className="shrink-0 text-sm">Đã chọn {sel.size}</b>
                <button disabled={busy} onClick={() => act(() => reviewResponses([...sel], 'approve'), 'Đã duyệt.')} className="btn bg-emerald-500 text-white hover:bg-emerald-600">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Duyệt</button>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                  <select value={reason} onChange={(e) => setReason(e.target.value)} className="input py-2">
                    {REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}
                    <option value="__custom">Lý do khác…</option>
                  </select>
                  {reason === '__custom' && <input value={custom} onChange={(e) => setCustom(e.target.value)} className="input py-2" placeholder="Ghi rõ lý do" />}
                  <button disabled={busy} onClick={() => act(() => reviewResponses([...sel], 'reject', reason === '__custom' ? custom : reason), 'Đã loại phiếu và hoàn điểm vào ví.')} className="btn bg-rose-500 text-white hover:bg-rose-600"><X className="h-4 w-4" /> Loại</button>
                </div>
              </div>
              <p className="px-4 pb-3 text-xs text-ink-mute">Người bị loại nhận 1 cảnh cáo và có thể khiếu nại. Loại oan bị admin đảo quyết định thì bạn mất uy tín, nên chỉ loại khi có bằng chứng.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-mute">
              <tr>
                <th className="w-10 p-4"><input type="checkbox" className="accent-brand-600" checked={list.filter((r) => r.status === 'pending').length > 0 && list.filter((r) => r.status === 'pending').every((r) => sel.has(r.id))} onChange={(e) => setSel(e.target.checked ? new Set(list.filter((r) => r.status === 'pending').map((r) => r.id)) : new Set())} /></th>
                <th className="p-4">Mã theo dõi</th>
                <th className="p-4">Người điền</th>
                <th className="p-4">Thời gian làm</th>
                <th className="p-4">Nộp lúc</th>
                <th className="p-4">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => {
                const f = flags?.get(r.token);
                const slow = r.seconds != null && r.seconds < s.minSeconds * 1.5;
                return (
                  <motion.tr key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 20) * 0.02 }} className={clsx('border-t border-brand-50 align-top transition hover:bg-brand-50/40', sel.has(r.id) && 'bg-brand-50/70')}>
                    <td className="p-4">{r.status === 'pending' && <input type="checkbox" className="accent-brand-600" checked={sel.has(r.id)} onChange={() => toggle(r.id)} />}</td>
                    <td className="p-4">
                      <span className="font-mono font-bold">{r.token}</span>
                      {s.synced && <span className={clsx('ml-1.5 chip', r.formSynced ? 'bg-emerald-50 text-emerald-700' : 'bg-ink/5 text-ink-mute')} title="Tín hiệu từ Google Form">{r.formSynced ? '🔗 đã nộp form' : 'chưa có tín hiệu'}</span>}
                      {f && <ul className="mt-1 space-y-0.5">{f.map((x) => <li key={x} className="flex gap-1 text-xs text-rose-600"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{x}</li>)}</ul>}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2"><Avatar name={r.name} hue={r.hue} size={30} /><div><p className="font-semibold">{r.name}</p><p className="text-xs text-ink-mute">Uy tín {r.rep} · {r.school}</p></div></div>
                    </td>
                    <td className="p-4">{r.seconds != null ? <span className={clsx('flex items-center gap-1', slow && 'font-semibold text-amber-600')}><Timer className="h-3.5 w-3.5" />{Math.floor(r.seconds / 60)}p {r.seconds % 60}s{slow && ' ⚡'}</span> : '—'}</td>
                    <td className="p-4 text-ink-soft">{r.submittedAt ? new Date(r.submittedAt).toLocaleString('vi-VN') : '—'}</td>
                    <td className="p-4">
                      <span className={clsx('chip', ST[r.status]?.[1])}>{ST[r.status]?.[0]}</span>
                      {r.reason && <p className="mt-1 max-w-[220px] text-xs text-ink-mute">{r.reason}</p>}
                      {r.dispute && <p className="mt-1 text-xs font-semibold text-brand-600">⚖️ Khiếu nại: {{ open: 'đang xét', upheld: 'giữ nguyên', overturned: 'đã đảo' }[r.dispute]}</p>}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
          {list.length === 0 && <p className="p-10 text-center text-ink-mute">Chưa có phiếu nào ở mục này.</p>}
        </div>
      </div>
    </div>
  );
}
