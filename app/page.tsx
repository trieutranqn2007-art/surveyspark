import Link from 'next/link';
import Hero from '@/components/Hero';
import { Reveal, Star4, CountUp, Avatar } from '@/components/ui';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { publicStats, RULES, surveyCounts } from '@/lib/rules';
import { Search, Zap, ShieldCheck, Trophy, Timer, KeyRound, Brain, UserCheck, Scale, FileSpreadsheet, ArrowRight } from 'lucide-react';
import SurveyCard from '@/components/SurveyCard';

const BAND = ['Khảo sát nhanh', 'Điểm uy tín', 'Chặn phiếu rác', 'Bảng xếp hạng', 'Nghiên cứu chất', 'Dữ liệu sạch', 'Đúng đối tượng'];

function Marquee() {
  const row = [...BAND, ...BAND];
  return (
    <div className="relative z-10 -mx-4 -rotate-[2deg] border-y-2 border-ink bg-brand-500 py-3.5 shadow-[0_6px_0_0_#2B2758]">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap hover:[animation-play-state:paused]">
        {[0, 1].map((k) => (
          <div key={k} className="flex items-center gap-8" aria-hidden={k === 1}>
            {row.map((w, i) => (
              <span key={i} className="flex items-center gap-8 text-xl font-extrabold text-white md:text-2xl">
                {w}
                <Star4 className="h-5 w-5 text-peach" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function Home() {
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const stats = publicStats(db);
  const top = Object.values(db.users).filter((u) => !u.banned && u.approvedCount > 0).sort((a, b) => b.approvedCount - a.approvedCount).slice(0, 3);
  const open = Object.values(db.surveys)
    .filter((s) => s.status === 'active')
    .sort((a, b) => (b.boostedUntil ?? 0) - (a.boostedUntil ?? 0) || b.createdAt - a.createdAt)
    .slice(0, 3)
    .map((s) => ({ s, c: surveyCounts(db, s.id), owner: db.users[s.ownerId]?.name ?? 'Ẩn danh' }));
  const speed = stats.hoursTo100;

  return (
    <>
      <Hero stats={{ users: stats.users, blocked: stats.blocked }} loggedIn={!!user} />

      <Marquee />

      {/* 02 · SỐ LIỆU */}
      <section className="mx-auto mt-16 max-w-5xl px-5">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { v: stats.users, label: 'Sinh viên đã tham gia', cls: 'bg-white text-ink shadow-sticker-lav', d: 0 },
            { v: stats.approved, label: 'Phiếu khảo sát hợp lệ đã hoàn thành', cls: 'bg-peach text-ink shadow-sticker', d: 0 },
            { v: speed ?? stats.avgFillMinutes, label: speed != null ? 'Giờ trung bình để đủ 100 phiếu' : 'Thời gian trung bình điền 1 phiếu', cls: 'bg-ink text-white shadow-sticker-peach', d: 1, pre: '~', suf: speed != null ? ' giờ' : ' phút' },
          ].map((x, i) => (
            <Reveal key={x.label} delay={i * 0.08}>
              <div className={`sticker-hover rounded-[1.4rem] border-2 border-ink px-6 py-5 ${x.cls}`}>
                <p className="text-4xl font-extrabold tracking-tight">
                  {x.pre}
                  <CountUp value={x.v} decimals={x.d} />
                  {x.suf && <span className="text-2xl">{x.suf}</span>}
                </p>
                <p className={`mt-1 text-sm ${x.cls.includes('bg-ink') ? 'text-white/80' : 'text-ink-soft'}`}>{x.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-ink-mute">Số liệu thật, cập nhật trực tiếp · <Link className="font-semibold underline hover:text-brand-600" href="/thong-ke">xem chi tiết</Link></p>
      </section>

      {/* 03 · BENTO */}
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Mọi thứ bạn cần cho một<br />bài <span className="text-brand-500">nghiên cứu xịn</span>
          </h2>
          <p className="max-w-xs text-sm text-ink-soft">Giúp người khác điền khảo sát, nhận điểm, rồi dùng điểm để tìm người trả lời cho khảo sát của bạn.</p>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Reveal className="md:col-span-2">
            <Link href={user ? '/quan-ly/tao' : '/dang-ky'} className="sticker-hover group relative flex h-full min-h-[230px] flex-col justify-end overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-7 text-white shadow-sticker-lav">
              <span className="absolute left-7 top-7 grid h-12 w-12 place-items-center rounded-xl border-2 border-ink bg-peach text-ink transition group-hover:rotate-12"><Search className="h-6 w-6" /></span>
              <span className="absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-[#3A3470] transition-transform duration-500 group-hover:scale-110" />
              <h3 className="relative text-2xl font-extrabold">Tìm người trả lời</h3>
              <p className="relative mt-1 max-w-md text-white/75">Đăng khảo sát và để cộng đồng sinh viên giúp bạn có đủ phiếu nhanh hơn, đúng đối tượng bạn cần.</p>
            </Link>
          </Reveal>
          <Reveal delay={0.08}>
            <Link href="/ho-so" className="sticker-hover group flex h-full min-h-[230px] flex-col justify-end rounded-[1.6rem] border-2 border-ink bg-peach p-7 shadow-sticker">
              <span className="mb-auto grid h-12 w-12 place-items-center rounded-xl border-2 border-ink bg-white transition group-hover:-rotate-12"><Zap className="h-6 w-6" fill="currentColor" /></span>
              <h3 className="mt-10 text-2xl font-extrabold">Điểm uy tín</h3>
              <p className="mt-1 text-ink-soft">Mỗi phiếu bạn điền tốt là một lần tích điểm.</p>
            </Link>
          </Reveal>
          <Reveal delay={0.12}>
            <Link href="/quy-dinh" className="sticker-hover group flex h-full min-h-[230px] flex-col justify-end rounded-[1.6rem] border-2 border-ink bg-white p-7 shadow-sticker-peach">
              <span className="mb-auto grid h-12 w-12 place-items-center rounded-xl border-2 border-ink bg-emerald-100 text-emerald-700 transition group-hover:rotate-12"><ShieldCheck className="h-6 w-6" /></span>
              <h3 className="mt-10 text-2xl font-extrabold">Chặn phiếu rác</h3>
              <p className="mt-1 text-ink-soft">Phiếu điền ẩu bị lọc tự động, dữ liệu của bạn luôn sạch.</p>
            </Link>
          </Reveal>
          <Reveal delay={0.16} className="md:col-span-2">
            <Link href="/bang-xep-hang" className="sticker-hover group grid h-full min-h-[230px] items-end gap-6 rounded-[1.6rem] border-2 border-ink bg-brand-100 p-7 shadow-sticker sm:grid-cols-[1fr_1.1fr]">
              <div>
                <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-ink bg-brand-500 text-white transition group-hover:-rotate-12"><Trophy className="h-6 w-6" /></span>
                <h3 className="mt-10 text-2xl font-extrabold">Bảng xếp hạng</h3>
                <p className="mt-1 text-ink-soft">Ai giúp cộng đồng nhiều nhất sẽ được vinh danh.</p>
              </div>
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => {
                  const u = top[i];
                  return (
                    <div key={i} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-white px-3 py-2 transition group-hover:translate-x-1" style={{ transitionDelay: `${i * 60}ms` }}>
                      <span className={`grid h-7 w-7 place-items-center rounded-full border-2 border-ink text-xs font-extrabold ${['bg-peach', 'bg-brand-300', 'bg-white'][i]}`}>{i + 1}</span>
                      {u ? <Avatar name={u.name} hue={i} size={26} /> : null}
                      <span className="flex-1 truncate text-sm font-bold">{u ? u.name : 'Chỗ này đang chờ bạn'}</span>
                      <span className="text-xs font-bold text-brand-600">{u ? `${u.approvedCount} phiếu` : '—'}</span>
                    </div>
                  );
                })}
              </div>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 04 · 3 BƯỚC */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <Reveal className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">3 bước là <span className="text-pink-500 [-webkit-text-stroke:1px_#2B2758]">bừng sáng</span></h2>
        </Reveal>
        <div className="relative mt-12 grid gap-10 md:grid-cols-3">
          <svg aria-hidden className="absolute left-[12%] right-[12%] top-9 hidden h-4 w-[76%] md:block" viewBox="0 0 100 4" preserveAspectRatio="none">
            <line x1="0" y1="2" x2="100" y2="2" stroke="#8F7CFF" strokeWidth="0.6" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
          </svg>
          {[
            { n: '01', t: 'Đăng khảo sát', d: 'Dán link Google Form, chọn đối tượng, đặt mã hoàn thành và câu kiểm tra chú ý.' },
            { n: '02', t: 'Điền để nhận điểm', d: `Giúp bạn bè điền form: mỗi phút = 1 điểm, phiếu tốt còn được +uy tín. Mới vào tặng ${RULES.welcomePoints} điểm.` },
            { n: '03', t: 'Nhận dữ liệu sạch', d: 'Phiếu rác bị chặn tự động, xuất báo cáo hợp lệ / bị loại để đưa thẳng vào bài.' },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 0.12}>
              <div className="relative">
                <p className="text-outline text-7xl font-extrabold leading-none tracking-tight">{s.n}</p>
                <h3 className="mt-4 text-xl font-extrabold">{s.t}</h3>
                <p className="mt-1 text-ink-soft">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CHỐNG GIAN LẬN */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <div className="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-ink p-8 text-white shadow-sticker-lav md:p-12">
          <span aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3A3470]" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_1.35fr]">
            <Reveal>
              <span className="chip border-2 border-white/30 bg-white/10 text-peach">✦ Không còn phiếu rác</span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">7 lớp bảo vệ<br /><span className="text-peach">dữ liệu của bạn</span></h2>
              <p className="mt-4 text-white/75">Nhóm Facebook đổi form không kiểm soát được ai điền thật, ai điền bừa. SurveySpark chặn từ đầu và cho bạn báo cáo phiếu hợp lệ / bị loại để viết phần làm sạch dữ liệu.</p>
              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border-2 border-white/20 bg-white/5 p-5"><p className="text-4xl font-extrabold text-peach"><CountUp value={stats.blocked} /></p><p className="text-sm text-white/70">phiếu rác đã bị chặn</p></div>
                <div className="rounded-2xl border-2 border-white/20 bg-white/5 p-5"><p className="text-4xl font-extrabold text-brand-300">{stats.approved + stats.blocked ? Math.round((stats.approved / (stats.approved + stats.blocked)) * 100) : 100}%</p><p className="text-sm text-white/70">phiếu được duyệt hợp lệ</p></div>
              </div>
            </Reveal>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Timer, t: 'Thời gian tối thiểu & tối đa', d: 'Bấm giờ từ lúc bắt đầu. Nộp nhanh bất thường thì tự loại.' },
                { icon: KeyRound, t: 'Mã hoàn thành + mã riêng', d: 'Mỗi người một mã điền sẵn vào form, đối chiếu từng dòng dữ liệu.' },
                { icon: Brain, t: 'Câu hỏi kiểm tra chú ý', d: 'Trả lời sai nghĩa là chưa đọc, không có điểm.' },
                { icon: FileSpreadsheet, t: 'Máy quét “chọn lụi”', d: 'Bắt phiếu chọn một đáp án cho mọi câu, phiếu trùng, thiếu mã.' },
                { icon: UserCheck, t: 'Ký quỹ & đồng bộ form', d: 'Điểm chỉ vào ví khi được duyệt; có thể đồng bộ thẳng với Google Form.' },
                { icon: Scale, t: 'Cảnh cáo, khiếu nại, chuộc lỗi', d: `${RULES.strikesToLock} cảnh cáo / 30 ngày thì khoá. Loại oan thì khiếu nại được.` },
              ].map((x, i) => (
                <Reveal key={i} delay={i * 0.05}>
                  <div className="group h-full rounded-2xl border-2 border-white/15 bg-white/5 p-5 transition hover:-translate-y-1 hover:border-peach hover:bg-white/10">
                    <x.icon className="h-7 w-7 text-peach transition group-hover:rotate-12 group-hover:scale-110" />
                    <h3 className="mt-3 font-extrabold">{x.t}</h3>
                    <p className="mt-1 text-sm text-white/70">{x.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* KHẢO SÁT MỚI */}
      {open.length > 0 && (
        <section className="mx-auto mt-28 max-w-6xl px-5">
          <Reveal className="mb-8 flex items-end justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Khảo sát <span className="text-brand-500">đang cần bạn</span></h2>
            <Link href="/khao-sat" className="btn-ghost">Xem tất cả <ArrowRight className="h-4 w-4" /></Link>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-3">
            {open.map(({ s, c, owner }, i) => (
              <Reveal key={s.id} delay={i * 0.1}>
                <SurveyCard s={{ id: s.id, title: s.title, description: s.description, field: s.field, estMinutes: s.estMinutes, reward: s.reward, target: s.target, approved: c.approved, boosted: (s.boostedUntil ?? 0) > Date.now(), deadline: s.deadline, owner, matches: true }} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 05 · KÊU GỌI */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-brand-500 p-8 text-white shadow-sticker-lg md:p-14">
            <span aria-hidden className="absolute right-24 -top-24 h-80 w-80 rounded-full bg-white/15" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/bolt.webp" alt="" aria-hidden className="absolute -bottom-8 right-6 h-44 rotate-[18deg] animate-wiggle md:h-56" />
            <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">Sẵn sàng để ý tưởng<br /><span className="text-peach">lóe sáng?</span></h2>
                <p className="mt-4 max-w-lg text-white/85">Tham gia cùng các bạn sinh viên và tìm người trả lời cho khảo sát đầu tiên. Đăng ký xong nhận ngay {RULES.welcomePoints} điểm.</p>
              </div>
              <Link href={user ? '/quan-ly/tao' : '/dang-ky'} className="btn-peach relative z-10 self-start px-7 py-4 text-base md:mr-40 md:self-center">
                {user ? 'Đăng khảo sát ngay' : 'Tạo tài khoản ngay'} <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
