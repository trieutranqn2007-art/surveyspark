import Link from 'next/link';
import { redirect } from 'next/navigation';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { surveyCounts, ownerStats, isPremium, RULES, costFor } from '@/lib/rules';
import BuyNudge from '@/components/BuyNudge';
import { PageHeader, Reveal, CountUp } from '@/components/ui';
import { Plus, Hourglass, CheckCircle2, XCircle, ArrowRight, Coins } from 'lucide-react';

const statusLabel: Record<string, [string, string]> = {
  active: ['Đang nhận phiếu', 'bg-emerald-50 text-emerald-700'],
  paused: ['Tạm dừng', 'bg-amber-50 text-amber-700'],
  closed: ['Đã đóng', 'bg-ink/5 text-ink-mute'],
  hidden: ['Bị ẩn (báo cáo)', 'bg-rose-50 text-rose-700'],
};

export default async function ManagePage() {
  const user = await currentUser();
  if (!user) redirect('/dang-nhap?next=/quan-ly');
  const db = await readDB();
  const mine = Object.values(db.surveys).filter((s) => s.ownerId === user.id).sort((a, b) => b.createdAt - a.createdAt);
  const os = ownerStats(db, user.id);
  const totals = mine.reduce((a, s) => { const c = surveyCounts(db, s.id); a.approved += c.approved; a.pending += c.pending; a.rejected += c.rejected + c.auto; return a; }, { approved: 0, pending: 0, rejected: 0 });
  const cap = isPremium(user) ? RULES.maxActiveSurveysPremium : RULES.maxActiveSurveys;
  const running = mine.filter((s) => s.status === 'active' || s.status === 'paused');
  const need = running.length ? Math.min(...running.map((s) => costFor(s.reward))) : 0;
  const pausedNoPoints = running.filter((s) => s.status === 'paused' && user.points < costFor(s.reward)).length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader eyebrow="Tìm người trả lời" title={<>Khảo sát <span className="text-gradient">của tôi</span></>} sub={`Đăng tối đa ${cap} khảo sát cùng lúc. Mỗi phiếu trả điểm cho người điền cộng ${Math.round(RULES.platformFee * 100)}% phí sàn từ ví của bạn; phiếu bị loại được hoàn lại toàn bộ.`}>
        <Link href="/quan-ly/tao" className="btn-primary shine px-6 py-3.5"><Plus className="h-5 w-5" /> Đăng khảo sát mới</Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Coins, l: 'Điểm trong ví', v: user.points, c: 'bg-pink-400 text-ink' },
          { icon: CheckCircle2, l: 'Phiếu hợp lệ đã nhận', v: totals.approved, c: 'bg-white text-ink' },
          { icon: Hourglass, l: 'Phiếu chờ bạn duyệt', v: totals.pending, c: 'bg-ink text-pink-400' },
          { icon: XCircle, l: 'Phiếu rác bị chặn', v: totals.rejected, c: 'bg-brand-200 text-ink' },
        ].map((x, i) => (
          <Reveal key={x.l} delay={i * 0.06}>
            <div className="card flex items-center gap-4">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink shadow-sticker ${x.c}`}><x.icon className="h-6 w-6" /></span>
              <div><p className="text-2xl font-extrabold"><CountUp value={x.v} /></p><p className="text-sm text-ink-soft">{x.l}</p></div>
            </div>
          </Reveal>
        ))}
      </div>
      {running.length > 0 && user.points < need && <BuyNudge points={user.points} need={need} paused={pausedNoPoints} />}
      {os.flagged && <p className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">⚠️ Tỉ lệ loại phiếu của bạn đang cao bất thường ({Math.round((1 - os.approveRate) * 100)}%). Con số này hiển thị công khai với người điền và admin đang theo dõi.</p>}

      <div className="mt-10 grid gap-4">
        {mine.length === 0 && (
          <Reveal>
            <div className="card py-14 text-center">
              <p className="text-5xl">📋</p>
              <h3 className="mt-3 text-xl font-bold">Bạn chưa đăng khảo sát nào</h3>
              <p className="mt-1 text-ink-soft">Điền vài khảo sát để tích điểm, rồi đăng form của bạn nhé.</p>
              <div className="mt-5 flex justify-center gap-3"><Link href="/khao-sat" className="btn-ghost">Đi tích điểm</Link><Link href="/quan-ly/tao" className="btn-primary">Đăng khảo sát</Link></div>
            </div>
          </Reveal>
        )}
        {mine.map((s, i) => {
          const c = surveyCounts(db, s.id);
          const pct = Math.min(100, Math.round((c.approved / s.target) * 100));
          const [label, cls] = statusLabel[s.status];
          return (
            <Reveal key={s.id} delay={i * 0.05}>
              <Link href={`/quan-ly/${s.id}`} className="glass group flex flex-col gap-4 rounded-[1.75rem] p-5 transition hover:-translate-y-0.5 hover:shadow-glow md:flex-row md:items-center">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className={`chip ${cls}`}>{label}</span>{c.pending > 0 && <span className="chip bg-brand-600 text-white">{c.pending} chờ duyệt</span>}</div>
                  <h3 className="mt-2 text-lg font-bold group-hover:text-brand-700">{s.title}</h3>
                  <p className="text-sm text-ink-mute">Đăng ngày {new Date(s.createdAt).toLocaleDateString('vi-VN')} · {costFor(s.reward)} điểm/phiếu (gồm phí sàn)</p>
                </div>
                <div className="w-full md:w-72">
                  <div className="mb-1 flex justify-between text-sm"><b>{c.approved}/{s.target}</b><span className="text-ink-mute">{pct}%</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div>
                </div>
                <ArrowRight className="hidden h-5 w-5 text-brand-500 transition group-hover:translate-x-1 md:block" />
              </Link>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
