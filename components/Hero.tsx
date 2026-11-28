'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import BoltArt from './BoltArt';

type Stats = { users: number; blocked: number };

const ease = [0.22, 1, 0.36, 1] as const;

/** Từng chữ "dán" xuống như sticker */
function Words({ text, delay, className }: { text: string; delay: number; className?: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <motion.span
          key={i}
          className={`mr-[.22em] inline-block ${className ?? ''}`}
          initial={{ opacity: 0, y: 50, rotate: 8, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: delay + i * 0.07 }}
        >
          {w}
        </motion.span>
      ))}
    </>
  );
}

export default function Hero({ stats, loggedIn }: { stats: Stats; loggedIn: boolean }) {
  return (
    <section className="relative overflow-hidden">
      {/* mảng màu nền như bản thiết kế */}
      <div aria-hidden className="absolute -left-40 top-24 -z-10 h-[460px] w-[460px] rounded-full bg-brand-100" />
      <div aria-hidden className="absolute -right-24 -top-20 -z-10 h-[620px] w-[620px] rounded-full bg-pink-100" />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-8 lg:grid-cols-[1.12fr_1fr] lg:pt-12">
        <div className="relative z-10">
          <motion.span
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink py-1 pl-1 pr-4 text-sm font-semibold text-white"
          >
            <span className="rounded-full border-2 border-ink bg-peach px-2.5 py-0.5 text-xs font-extrabold uppercase text-ink">Mới</span>
            Nền tảng trao đổi khảo sát cho sinh viên Việt Nam
          </motion.span>

          <h1 className="mt-7 text-[2.55rem] font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-[3.6rem] lg:text-[3.55rem] xl:text-[4.05rem]">
            <Words text="Khảo sát" delay={0.1} />
            <br />
            <Words text="dễ hơn, nghiên cứu" delay={0.25} />
            <br className="hidden lg:block" />
            <motion.span
              className="relative inline-block"
              initial={{ opacity: 0, scale: 0.4, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 11, delay: 0.6 }}
            >
              <span className="text-brand-500">chất hơn</span>
              <motion.span
                className="inline-block text-peach [-webkit-text-stroke:2px_#2B2758]"
                animate={{ rotate: [0, 14, -8, 0] }}
                transition={{ duration: 0.6, delay: 1.2, repeat: Infinity, repeatDelay: 5.9 }}
              >
                !
              </motion.span>
              <svg viewBox="0 0 300 26" className="absolute -bottom-3 left-0 w-[88%]" preserveAspectRatio="none" aria-hidden>
                <motion.path
                  d="M4 16 C 70 4, 150 26, 296 10"
                  stroke="#FFBE9E"
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, delay: 1.05, ease }}
                />
              </svg>
            </motion.span>
          </h1>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.8, ease }} className="mt-8 max-w-xl text-lg leading-relaxed text-ink-soft">
            Đăng khảo sát, tìm người trả lời thật nhanh, tích <b className="text-ink">điểm uy tín</b> khi giúp bạn bè — và góp phần vào những nghiên cứu ý nghĩa hơn.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.95, ease }} className="mt-9 flex flex-wrap items-center gap-4">
            <Link href={loggedIn ? '/quan-ly/tao' : '/dang-ky'} className="btn-primary group px-7 py-4 text-base">
              Bắt đầu ngay <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </Link>
            <Link href="/khao-sat" className="btn-ghost px-7 py-4 text-base">Khám phá khảo sát</Link>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="mt-7 flex items-center gap-3">
            <div className="flex -space-x-2.5">
              {['bg-peach', 'bg-brand-500', 'bg-ink'].map((c, i) => (
                <motion.span key={c} className={`h-8 w-8 rounded-full border-2 border-ink ${c}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 1.35 + i * 0.1 }} />
              ))}
            </div>
            <p className="text-sm text-ink-soft"><b className="text-ink">{stats.users.toLocaleString('vi-VN')} sinh viên</b> đã tham gia cộng đồng</p>
          </motion.div>
        </div>

        <div className="relative">
          <BoltArt blocked={stats.blocked} />
        </div>
      </div>
    </section>
  );
}
