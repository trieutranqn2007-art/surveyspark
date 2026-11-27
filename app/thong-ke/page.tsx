import { readDB } from '@/lib/db';
import { publicStats } from '@/lib/rules';
import { PageHeader, Reveal, CountUp } from '@/components/ui';
import StatsChart from '@/components/StatsChart';
import { Users, FileText, CheckCircle2, ShieldX, Zap, Clock } from 'lucide-react';

export default async function StatsPage() {
  const db = await readDB();
  const s = publicStats(db);
  const validRate = s.approved + s.blocked ? (s.approved / (s.approved + s.blocked)) * 100 : 0;
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHeader eyebrow="Số liệu thật, cập nhật trực tiếp" title={<>Thống kê <span className="text-gradient">nền tảng</span></>} sub="Dùng trang này khi thuyết trình: bao nhiêu người dùng, bao nhiêu phiếu, bao lâu thì đủ 100 phiếu, bao nhiêu phiếu rác bị chặn." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { icon: Users, l: 'Người dùng', v: s.users, c: 'from-sky-400 to-brand-500' },
          { icon: FileText, l: `Khảo sát (${s.activeSurveys} đang mở)`, v: s.surveys, c: 'from-brand-500 to-pink-500' },
          { icon: CheckCircle2, l: 'Phiếu hợp lệ', v: s.approved, c: 'from-emerald-400 to-teal-500' },
          { icon: ShieldX, l: `Phiếu rác bị chặn (${s.autoBlocked} tự động)`, v: s.blocked, c: 'from-rose-400 to-pink-500' },
          { icon: Zap, l: s.hoursTo100 != null ? `Giờ TB để đủ 100 phiếu (${s.completedSurveys} khảo sát)` : 'Giờ TB để đủ 100 phiếu (chưa có dữ liệu)', v: s.hoursTo100 ?? 0, c: 'from-amber-400 to-orange-500', d: 1 },
          { icon: Clock, l: 'Phút TB để điền 1 phiếu hợp lệ', v: s.avgFillMinutes, c: 'from-brand-600 to-brand-400', d: 1 },
        ].map((x, i) => (
          <Reveal key={x.l} delay={i * 0.05}>
            <div className="card flex items-center gap-4">
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${x.c} text-white shadow-lg`}><x.icon className="h-7 w-7" /></span>
              <div><p className="text-3xl font-extrabold"><CountUp value={x.v} decimals={x.d ?? 0} /></p><p className="text-sm text-ink-soft">{x.l}</p></div>
            </div>
          </Reveal>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Reveal><StatsChart days={s.days} /></Reveal>
        <Reveal delay={0.1}>
          <div className="card h-full">
            <h3 className="font-bold">Chất lượng dữ liệu</h3>
            <div className="relative mx-auto my-6 h-40 w-40">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#E9E5FF" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="url(#g)" strokeWidth="3.5" strokeDasharray={`${validRate} 100`} strokeLinecap="round" />
                <defs><linearGradient id="g"><stop offset="0" stopColor="#7B61FF" /><stop offset="1" stopColor="#E455C5" /></linearGradient></defs>
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center"><div><p className="text-3xl font-extrabold">{validRate.toFixed(0)}%</p><p className="text-xs text-ink-mute">hợp lệ</p></div></div>
            </div>
            <h4 className="mb-2 text-sm font-semibold">Lý do phiếu bị chặn</h4>
            <div className="space-y-2">
              {s.reasons.length === 0 && <p className="text-sm text-ink-mute">Chưa có phiếu nào bị chặn.</p>}
              {s.reasons.slice(0, 6).map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between text-xs"><span className="line-clamp-1 pr-2">{k}</span><b>{v}</b></div>
                  <div className="mt-1 h-1.5 rounded-full bg-rose-100"><div className="h-full rounded-full bg-rose-400" style={{ width: `${(v / s.blocked) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
