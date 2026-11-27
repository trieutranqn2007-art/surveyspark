import Link from 'next/link';
import Hero from '@/components/Hero';
import { Reveal, Star4, Tilt } from '@/components/ui';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { publicStats, RULES, surveyCounts } from '@/lib/rules';
import { Check, X, Timer, KeyRound, Brain, UserCheck, Scale, FileSpreadsheet, ClipboardList, Coins, Send, ArrowRight } from 'lucide-react';
import SurveyCard from '@/components/SurveyCard';

export default async function Home() {
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const stats = publicStats(db);
  const open = Object.values(db.surveys)
    .filter((s) => s.status === 'active')
    .sort((a, b) => (b.boostedUntil ?? 0) - (a.boostedUntil ?? 0) || b.createdAt - a.createdAt)
    .slice(0, 3)
    .map((s) => ({ s, c: surveyCounts(db, s.id), owner: db.users[s.ownerId]?.name ?? 'Ẩn danh' }));

  return (
    <>
      <Hero stats={stats} loggedIn={!!user} />

      {/* HOW IT WORKS */}
      <section className="mx-auto mt-28 max-w-7xl px-5">
        <Reveal className="text-center">
          <p className="font-script text-2xl text-pink-500">Cho đi 5 phút, nhận lại 100 phiếu</p>
          <h2 className="mt-1 text-3xl font-extrabold md:text-5xl">Hoạt động như thế nào?</h2>
        </Reveal>
        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-16 hidden h-0.5 bg-gradient-to-r from-brand-200 via-pink-400/60 to-brand-200 md:block" />
          {[
            { icon: ClipboardList, n: '01', t: 'Điền khảo sát của bạn bè', d: 'Chọn form phù hợp với hồ sơ của bạn, điền thật lòng, nhập mã hoàn thành ở cuối form.' },
            { icon: Coins, n: '02', t: 'Nhận điểm vào ví', d: 'Mỗi phút bạn bỏ ra = 1 điểm. Điểm vào ví khi chủ form duyệt, tối đa 72 giờ.' },
            { icon: Send, n: '03', t: 'Đăng khảo sát của bạn', d: 'Dùng điểm để có người điền form của mình, đúng đối tượng, có báo cáo chất lượng.' },
          ].map((s, i) => (
            <Reveal key={i} delay={i * 0.12}>
              <Tilt className="card relative h-full text-center">
                <span className="relative mx-auto grid h-20 w-20 place-items-center rounded-[1.6rem] bg-gradient-to-br from-brand-600 to-pink-500 text-white shadow-glow">
                  <s.icon className="h-9 w-9" />
                  <span className="absolute -right-3 -top-3 rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-brand-600 shadow">{s.n}</span>
                </span>
                <h3 className="mt-5 text-xl font-bold">{s.t}</h3>
                <p className="mt-2 text-ink-soft">{s.d}</p>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ANTI-FRAUD */}
      <section className="mx-auto mt-28 max-w-7xl px-5">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-ink via-[#2a2163] to-brand-800 p-8 text-white md:p-14">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-pink-500/30 blur-3xl" />
          <div className="absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-brand-500/40 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_1.3fr]">
            <Reveal>
              <span className="chip bg-white/10 text-brand-200 ring-1 ring-white/20"><Star4 className="h-3 w-3" /> Không còn phiếu rác</span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">7 lớp bảo vệ<br />chất lượng dữ liệu</h2>
              <p className="mt-4 text-white/75">
                Nhóm Facebook đổi form không kiểm soát được ai điền thật, ai điền bừa. SurveySpark chặn phiếu rác ngay từ đầu và cho bạn một
                <b className="text-white"> báo cáo phiếu hợp lệ / bị loại</b> để đưa thẳng vào phần làm sạch dữ liệu của bài nghiên cứu.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/15">
                  <p className="text-4xl font-extrabold">{stats.blocked}</p>
                  <p className="text-sm text-white/70">phiếu rác đã bị chặn</p>
                </div>
                <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/15">
                  <p className="text-4xl font-extrabold">{stats.submitted ? Math.round((stats.approved / Math.max(1, stats.approved + stats.blocked)) * 100) : 100}%</p>
                  <p className="text-sm text-white/70">phiếu được duyệt hợp lệ</p>
                </div>
              </div>
            </Reveal>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Timer, t: 'Thời gian tối thiểu', d: 'Hệ thống bấm giờ từ lúc mở form. Nộp nhanh bất thường thì tự động loại.' },
                { icon: KeyRound, t: 'Mã hoàn thành + mã theo dõi', d: 'Mỗi người nhận một mã riêng được điền sẵn vào form, chủ form đối chiếu được từng dòng dữ liệu.' },
                { icon: Brain, t: 'Câu hỏi kiểm tra chú ý', d: 'Hỏi lại một chi tiết trong form. Trả lời sai nghĩa là chưa đọc thì không có điểm.' },
                { icon: FileSpreadsheet, t: 'Máy quét “chọn lụi”', d: 'Tải file kết quả lên, hệ thống phát hiện phiếu chọn một đáp án cho mọi câu, phiếu trùng, phiếu thiếu mã.' },
                { icon: UserCheck, t: 'Ký quỹ điểm & duyệt', d: 'Điểm chỉ vào ví khi chủ form duyệt. Phiếu bị loại thì hoàn điểm cho chủ form.' },
                { icon: Scale, t: 'Cảnh cáo, khoá, khiếu nại', d: `${RULES.strikesToLock} cảnh cáo / 30 ngày thì khoá nhận điểm. Chủ form loại oan bị trừ uy tín khi khiếu nại thắng.` },
              ].map((x, i) => (
                <Reveal key={i} delay={i * 0.06}>
                  <div className="group h-full rounded-3xl bg-white/[.07] p-5 ring-1 ring-white/10 transition hover:-translate-y-1 hover:bg-white/[.12]">
                    <x.icon className="h-7 w-7 text-pink-400 transition group-hover:scale-110" />
                    <h3 className="mt-3 font-bold">{x.t}</h3>
                    <p className="mt-1 text-sm text-white/70">{x.d}</p>
                  </div>
                </Reveal>
              ))}
              <Reveal delay={0.4} className="sm:col-span-2">
                <div className="rounded-3xl bg-gradient-to-r from-brand-500/40 to-pink-500/40 p-5 ring-1 ring-white/20">
                  <b>+ Chống nhiều tài khoản:</b> <span className="text-white/80">giới hạn đăng ký theo mạng, nhận diện thiết bị, cấm điền chéo giữa các tài khoản cùng máy, tối đa {RULES.dailyCap} phiếu/ngày.</span>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* OPEN SURVEYS */}
      {open.length > 0 && (
        <section className="mx-auto mt-28 max-w-7xl px-5">
          <Reveal className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="font-script text-2xl text-pink-500">Đang cần bạn giúp</p>
              <h2 className="text-3xl font-extrabold md:text-4xl">Khảo sát mới nhất</h2>
            </div>
            <Link href="/khao-sat" className="btn-soft">Xem tất cả <ArrowRight className="h-4 w-4" /></Link>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {open.map(({ s, c, owner }, i) => (
              <Reveal key={s.id} delay={i * 0.1}>
                <SurveyCard s={{ id: s.id, title: s.title, description: s.description, field: s.field, estMinutes: s.estMinutes, reward: s.reward, target: s.target, approved: c.approved, boosted: (s.boostedUntil ?? 0) > Date.now(), deadline: s.deadline, owner, matches: true }} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* COMPARISON */}
      <section className="mx-auto mt-28 max-w-5xl px-5">
        <Reveal className="text-center">
          <h2 className="text-3xl font-extrabold md:text-4xl">Vì sao không chỉ là <span className="text-gradient">nhóm đổi form</span>?</h2>
          <p className="mt-2 text-ink-soft">Khoảng trống giữa “free nhưng loạn” và “xịn nhưng đắt”</p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="glass-strong mt-10 overflow-x-auto rounded-[2rem]">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="p-5"></th>
                  <th className="p-5 font-semibold text-ink-soft">Nhóm Facebook</th>
                  <th className="p-5 font-semibold text-ink-soft">Panel trả phí</th>
                  <th className="bg-gradient-to-b from-brand-100 to-transparent p-5 font-extrabold text-brand-700">SurveySpark ✨</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Chi phí', 'Miễn phí', 'Vài triệu đồng / khảo sát', 'Miễn phí, trả bằng thời gian'],
                  ['Kiểm soát điền bừa', false, true, true],
                  ['Lọc đúng đối tượng', false, true, true],
                  ['Báo cáo phiếu hợp lệ / bị loại', false, true, true],
                  ['Dành cho sinh viên Việt Nam', true, false, true],
                  ['Công bằng 2 chiều (khiếu nại)', false, false, true],
                ].map((row, i) => (
                  <tr key={i} className="border-t border-brand-100/70">
                    <td className="p-5 font-semibold">{row[0]}</td>
                    {row.slice(1).map((v, j) => (
                      <td key={j} className={`p-5 ${j === 2 ? 'bg-brand-50/60 font-semibold' : ''}`}>
                        {typeof v === 'boolean' ? (v ? <Check className="h-5 w-5 text-emerald-500" /> : <X className="h-5 w-5 text-rose-400" />) : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-28 max-w-5xl px-5">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-brand-600 via-brand-500 to-pink-500 p-10 text-center text-white shadow-glow md:p-16">
            <Star4 className="absolute left-10 top-10 h-10 w-10 animate-twinkle text-white/70" />
            <Star4 className="absolute bottom-10 right-16 h-14 w-14 animate-twinkle text-white/60 [animation-delay:1s]" />
            <Star4 className="absolute right-1/3 top-6 h-6 w-6 animate-twinkle text-amber-200 [animation-delay:2s]" />
            <h2 className="text-3xl font-extrabold md:text-5xl">Deadline đang tới gần?</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/85">Đăng ký trong 1 phút, nhận ngay {RULES.welcomePoints} điểm chào mừng và bắt đầu thu phiếu cho đề tài của bạn.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={user ? '/quan-ly/tao' : '/dang-ky'} className="btn bg-white px-7 py-4 text-base text-brand-700 shadow-xl hover:-translate-y-0.5">Tạo tài khoản miễn phí</Link>
              <Link href="/khao-sat" className="btn px-7 py-4 text-base text-white ring-2 ring-white/60 hover:bg-white/10">Xem khảo sát đang mở</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
