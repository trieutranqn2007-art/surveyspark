'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Rocket, Search, ArrowRight, Heart, Users, ClipboardCheck, Zap, ShieldCheck, Target, Gift, BarChart3 } from 'lucide-react';
import { CountUp, Sparkles, Star4 } from './ui';

type Stats = { users: number; approved: number; hoursTo100: number | null; blocked: number; avgFillMinutes: number };

const ease = [0.22, 1, 0.36, 1] as const;

export default function Hero({ stats, loggedIn }: { stats: Stats; loggedIn: boolean }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const imgX = useTransform(sx, (v) => v * 18);
  const imgY = useTransform(sy, (v) => v * 14);
  const farX = useTransform(sx, (v) => v * -30);
  const farY = useTransform(sy, (v) => v * -22);

  const speed = stats.hoursTo100 == null ? null : stats.hoursTo100;

  return (
    <section
      className="relative overflow-hidden"
      onMouseMove={(e) => {
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <Sparkles count={22} />
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 pb-10 pt-8 lg:grid-cols-[1.12fr_1fr] lg:pt-14">
        <div className="relative z-10">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
          >
            <Star4 className="h-4 w-4 text-pink-500" />
            Nền tảng trao đổi khảo sát dành cho sinh viên Việt Nam
            <Heart className="h-4 w-4 fill-pink-500 text-pink-500" />
          </motion.span>

          <h1 className="mt-7 text-[2.15rem] font-extrabold leading-[1.1] tracking-tight sm:text-6xl lg:text-[3.35rem] xl:text-[3.9rem]">
            {['Khảo', 'sát', 'dễ', 'hơn,'].map((w, i) => (
              <motion.span key={i} className="mr-[.25em] inline-block" initial={{ opacity: 0, y: 40, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease }}>
                {w}
              </motion.span>
            ))}
            <br />
            {['Nghiên', 'cứu'].map((w, i) => (
              <motion.span key={i} className="mr-[.25em] inline-block" initial={{ opacity: 0, y: 40, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.4 + i * 0.07, ease }}>
                {w}
              </motion.span>
            ))}
            <motion.span
              className="relative inline-block font-script text-[1.15em] font-bold"
              initial={{ opacity: 0, scale: 0.6, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, rotate: -3 }}
              transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.65 }}
            >
              <span className="bg-gradient-to-r from-brand-500 via-pink-500 to-pink-400 bg-clip-text pr-2 text-transparent">chất hơn!</span>
              <svg viewBox="0 0 300 24" className="absolute -bottom-2 left-0 w-full" preserveAspectRatio="none" aria-hidden>
                <motion.path
                  d="M4 16 C 80 4, 200 2, 296 12"
                  stroke="url(#ul)"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 1.1, ease }}
                />
                <defs>
                  <linearGradient id="ul" x1="0" x2="1">
                    <stop offset="0" stopColor="#B7A9FF" />
                    <stop offset="1" stopColor="#E455C5" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.span>
          </h1>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.8, ease }} className="mt-7 max-w-xl text-lg leading-relaxed text-ink-soft">
            <b className="text-ink">SurveySpark</b> giúp bạn tìm người trả lời khảo sát nhanh chóng <Star4 className="inline h-4 w-4 text-brand-400" />, nhận điểm uy tín và góp phần vào những nghiên cứu ý nghĩa hơn!
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.95, ease }} className="mt-9 flex flex-wrap items-center gap-4">
            <Link href={loggedIn ? '/quan-ly/tao' : '/dang-ky'} className="btn-primary shine px-7 py-4 text-base">
              <Rocket className="h-5 w-5" /> Bắt đầu ngay <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </Link>
            <Link href="/khao-sat" className="btn-ghost px-7 py-[14px] text-base">
              <Search className="h-5 w-5" /> Khám phá ngay
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="mt-5 flex items-start gap-2 pl-8">
            <svg width="60" height="46" viewBox="0 0 60 46" fill="none" className="text-ink-soft" aria-hidden>
              <motion.path d="M8 4 C 6 24, 22 38, 52 38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.7, duration: 0.8 }} />
              <path d="M2 12 L8 3 L14 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M46 32 L53 38 L46 44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="-rotate-6 font-script text-xl leading-tight text-ink-soft">
              Cùng SurveySpark<br />bắt đầu hành trình nghiên cứu nhé! <Heart className="inline h-4 w-4 fill-brand-300 text-brand-400" />
            </p>
          </motion.div>
        </div>

        <motion.div
          className="relative -mx-5 lg:-mr-24"
          initial={{ opacity: 0, scale: 0.92, x: 40 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 1.1, delay: 0.2, ease }}
        >
          <motion.div style={{ x: farX, y: farY }} className="absolute -right-4 top-10 h-40 w-40 rounded-full bg-pink-300/30 blur-3xl" />
          <motion.div style={{ x: imgX, y: imgY }} className="animate-float-slow">
            <Image src="/hero.webp" alt="Linh vật ngôi sao SurveySpark cầm bảng khảo sát" width={840} height={545} priority className="sparkle-mask h-auto w-full select-none" />
          </motion.div>
          <motion.div style={{ x: farX, y: farY }} className="pointer-events-none absolute inset-0">
            <Star4 className="absolute left-[12%] top-[8%] h-6 w-6 animate-twinkle text-white drop-shadow-[0_0_8px_#B7A9FF]" />
            <Star4 className="absolute right-[18%] top-[62%] h-8 w-8 animate-twinkle text-white drop-shadow-[0_0_10px_#F178D6] [animation-delay:1.2s]" />
            <Star4 className="absolute left-[40%] bottom-[6%] h-5 w-5 animate-twinkle text-amber-300 [animation-delay:2s]" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4, duration: 0.6 }}
            className="glass-strong absolute bottom-[10%] left-[4%] hidden items-center gap-3 rounded-2xl px-4 py-3 sm:flex"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-600"><ShieldCheck className="h-5 w-5" /></span>
            <span className="text-sm">
              <b className="block">{stats.blocked.toLocaleString('vi-VN')} phiếu rác</b>
              <span className="text-ink-mute">đã bị chặn tự động</span>
            </span>
          </motion.div>
        </motion.div>
      </div>

      {/* live stats */}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.8, ease }} className="relative mx-auto max-w-5xl px-5">
        <Star4 className="absolute -left-2 top-6 h-7 w-7 animate-twinkle text-amber-300" />
        <Star4 className="absolute -right-2 top-2 h-6 w-6 animate-twinkle text-amber-300 [animation-delay:1.5s]" />
        <div className="glass-strong grid grid-cols-1 divide-y divide-brand-100 rounded-[2rem] px-4 py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { icon: Users, color: 'text-brand-500', v: stats.users, label: 'Sinh viên đã tham gia', suffix: '' },
            { icon: ClipboardCheck, color: 'text-brand-600', v: stats.approved, label: 'Phiếu khảo sát hợp lệ đã hoàn thành', suffix: '' },
            { icon: Zap, color: 'text-amber-400', v: speed ?? stats.avgFillMinutes, label: speed != null ? 'Giờ trung bình để đủ 100 phiếu' : 'Phút trung bình để điền 1 phiếu', suffix: speed != null ? ' giờ' : ' phút', dec: 1, prefix: '~' },
          ].map((s, i) => (
            <div key={i} className="flex items-center justify-center gap-4 px-6 py-5">
              <s.icon className={`h-10 w-10 ${s.color}`} />
              <div>
                <p className="text-3xl font-extrabold tracking-tight">
                  {s.prefix}
                  <CountUp value={s.v} decimals={s.dec ?? 0} suffix={s.suffix} />
                </p>
                <p className="text-sm text-ink-soft">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-ink-mute">Số liệu thật, cập nhật trực tiếp từ hệ thống · <Link className="underline hover:text-brand-600" href="/thong-ke">xem chi tiết</Link></p>
      </motion.div>

      {/* feature cards */}
      <div className="mx-auto mt-10 grid max-w-7xl gap-5 px-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: ShieldCheck, title: 'Chống gian lận thông minh', sub: 'Đảm bảo dữ liệu chất lượng', grad: 'from-sky-400 to-brand-500', href: '/quy-dinh' },
          { icon: Target, title: 'Lọc đối tượng linh hoạt', sub: 'Đúng người – Đúng đề tài', grad: 'from-brand-500 to-pink-500', href: '/quan-ly/tao' },
          { icon: Gift, title: 'Tích điểm & Đổi thưởng', sub: 'Giúp người, người giúp lại', grad: 'from-pink-400 to-rose-500', href: '/khao-sat' },
          { icon: BarChart3, title: 'Báo cáo chi tiết', sub: 'Minh bạch, dễ đưa vào bài', grad: 'from-brand-600 to-brand-400', href: '/thong-ke' },
        ].map((f, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25 + i * 0.1, duration: 0.7, ease }}>
            <Link href={f.href} className="glass shine group flex items-center gap-4 rounded-[1.75rem] p-5 transition hover:-translate-y-1 hover:shadow-glow">
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${f.grad} text-white shadow-lg transition group-hover:rotate-6 group-hover:scale-110`}>
                <f.icon className="h-7 w-7" />
              </span>
              <span>
                <b className="block leading-tight">{f.title}</b>
                <span className="text-sm text-ink-soft">{f.sub}</span>
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
