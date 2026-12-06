import { notFound } from 'next/navigation';
import Link from 'next/link';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { buildFormLink, matches, ownerStats, surveyCounts, isLocked, YEARS, GENDERS, REGIONS, maxSecondsFor, RULES } from '@/lib/rules';
import { mailEnabled } from '@/lib/mail';
import { Avatar, Reveal } from '@/components/ui';
import FillFlow from '@/components/FillFlow';
import { Clock, Coins, Users, ShieldCheck, CalendarClock, Timer, ArrowLeft } from 'lucide-react';

export default async function SurveyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const s = db.surveys[id];
  if (!s || (s.status === 'hidden' && user?.id !== s.ownerId && user?.role !== 'admin')) notFound();
  const owner = db.users[s.ownerId];
  const c = surveyCounts(db, s.id);
  const os = ownerStats(db, s.ownerId);
  const resp = user ? Object.values(db.responses).find((r) => r.surveyId === s.id && r.userId === user.id && r.status !== 'expired') : undefined;

  let state: Parameters<typeof FillFlow>[0]['state'];
  if (!user) state = { kind: 'guest' };
  else if (user.id === s.ownerId) state = { kind: 'owner' };
  else if (resp?.status === 'started')
    state = { kind: 'started', responseId: resp.id, token: resp.token, link: buildFormLink(s, resp.token), startedAt: resp.startedAt, attemptsLeft: 3 - resp.codeAttempts, check: s.check ? { question: s.check.question, options: s.check.options } : null, minSeconds: s.minSeconds, maxSeconds: maxSecondsFor(s), synced: !!s.hookLastAt };
  else if (resp)
    state = {
      kind: 'done', responseId: resp.id, status: resp.status, reason: resp.autoReason ?? resp.rejectReason, reward: resp.reward, token: resp.token,
      dispute: resp.dispute?.status ?? null,
      canDispute: resp.status === 'rejected' && !resp.dispute && Date.now() - (resp.reviewedAt ?? 0) < RULES.disputeWindowMs,
    };
  else if (s.status !== 'active') state = { kind: 'closed' };
  else if (mailEnabled() && !user.emailVerified) state = { kind: 'verify' };
  else if (isLocked(user)) state = { kind: 'blocked', reason: `Tài khoản đang bị khoá nhận điểm tới ${new Date(user.lockedUntil!).toLocaleString('vi-VN')}.` };
  else if (user.screened?.[s.id] === false) state = { kind: 'blocked', reason: 'Theo câu trả lời sàng lọc, bạn không thuộc nhóm đối tượng mà nghiên cứu này cần. Cảm ơn bạn, hãy thử khảo sát khác nhé!' };
  else if (!matches(s, user)) state = { kind: 'blocked', reason: user.reputation < s.filters.minReputation ? `Khảo sát yêu cầu uy tín tối thiểu ${s.filters.minReputation} (bạn đang có ${user.reputation}).` : 'Hồ sơ của bạn không thuộc đối tượng khảo sát này.' };
  else if (s.screen && user.screened?.[s.id] !== true) state = { kind: 'screen', question: s.screen.question, options: s.screen.options };
  else state = { kind: 'ready' };

  const f = s.filters;
  const target = [
    f.genders.length ? f.genders.map((g) => GENDERS.find((x) => x.v === g)?.l).join(', ') : null,
    f.years.length ? f.years.map((g) => YEARS.find((x) => x.v === g)?.l).join(', ') : null,
    f.regions.length ? f.regions.map((g) => REGIONS.find((x) => x.v === g)?.l).join(', ') : null,
    f.schools.length ? 'Trường: ' + f.schools.join(', ') : null,
    f.majors.length ? 'Ngành: ' + f.majors.join(', ') : null,
  ].filter(Boolean);
  const pct = Math.min(100, Math.round((c.approved / s.target) * 100));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <Link href="/khao-sat" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Tất cả khảo sát</Link>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Reveal>
          <div className="card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-brand-50 text-brand-700">{s.field}</span>
              {s.status !== 'active' && <span className="chip bg-ink/5 text-ink-mute">{s.status === 'closed' ? 'Đã đóng' : s.status === 'paused' ? 'Tạm dừng' : 'Đang bị ẩn'}</span>}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight">{s.title}</h1>
            <p className="mt-4 whitespace-pre-line text-ink-soft">{s.description}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Clock, l: 'Thời gian', v: `~${s.estMinutes} phút` },
                { icon: Coins, l: 'Phần thưởng', v: `+${s.reward} điểm` },
                { icon: Timer, l: 'Tối thiểu', v: s.minSeconds >= 120 ? `${Math.round(s.minSeconds / 60)} phút` : `${s.minSeconds} giây` },
                { icon: CalendarClock, l: 'Hạn chót', v: s.deadline ? new Date(s.deadline).toLocaleDateString('vi-VN') : 'Không' },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl bg-white/70 p-3 ring-1 ring-brand-100">
                  <x.icon className="h-5 w-5 text-brand-500" />
                  <p className="mt-1 text-xs text-ink-mute">{x.l}</p>
                  <p className="font-bold">{x.v}</p>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-sm"><span className="flex items-center gap-1.5 font-semibold"><Users className="h-4 w-4" /> {c.approved}/{s.target} phiếu hợp lệ</span><span className="text-ink-mute">{c.pending} chờ duyệt · {c.started} đang làm</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>
            </div>
            <div className="mt-6 rounded-2xl bg-brand-50/70 p-4 text-sm">
              <p className="font-semibold">🎯 Đối tượng khảo sát</p>
              <p className="mt-1 text-ink-soft">{target.length ? target.join(' · ') : 'Tất cả sinh viên'} · Uy tín tối thiểu {f.minReputation}{s.screen ? ' · Có câu hỏi sàng lọc' : ''}</p>
              <p className="mt-2 text-xs text-ink-mute">Hệ thống tự so hồ sơ của bạn với đối tượng trên; ai không phù hợp sẽ không được điền, để dữ liệu của nhóm nghiên cứu đúng mẫu.</p>
            </div>
          </div>
        </Reveal>

        <div className="space-y-6">
          <Reveal delay={0.1}>
            <FillFlow surveyId={s.id} state={state} reward={s.reward} estMinutes={s.estMinutes} minSeconds={s.minSeconds} maxSeconds={maxSecondsFor(s)} synced={!!s.hookLastAt} redeemAfter={RULES.redeemAfter} />
          </Reveal>
          <Reveal delay={0.2}>
            <div className="card">
              <div className="flex items-center gap-3">
                <Avatar name={owner?.name ?? '?'} hue={owner?.avatarHue ?? 200} size={48} />
                <div>
                  <p className="font-bold">{owner?.name}</p>
                  <p className="text-sm text-ink-mute">{owner?.school}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-brand-100">
                <ShieldCheck className={`h-8 w-8 ${os.flagged ? 'text-rose-500' : 'text-emerald-500'}`} />
                <div className="text-sm">
                  <p className="font-bold">Tỉ lệ duyệt phiếu: {Math.round(os.approveRate * 100)}%</p>
                  <p className="text-ink-mute">{os.reviewed ? `${os.reviewed} phiếu đã xét · ${os.overturned} khiếu nại bị đảo` : 'Chủ form mới, chưa có lịch sử duyệt'}</p>
                </div>
              </div>
              {os.flagged && <p className="mt-2 text-xs text-rose-600">⚠️ Chủ form này loại phiếu nhiều bất thường và đang được admin theo dõi.</p>}
              <p className="mt-3 text-xs text-ink-mute">Công khai để đảm bảo công bằng: chủ form không thể loại phiếu bừa để lấy dữ liệu miễn phí.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
