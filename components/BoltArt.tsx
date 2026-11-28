'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Zap, ShieldCheck, Check } from 'lucide-react';
import clsx from 'clsx';
import { Star4 } from './ui';

/**
 * Tia sét làm nhân vật chính: giáng xuống, chớp sáng, sóng xung kích lan ra, cả khối rung lên.
 * Cứ vài giây lại "zap" một lần; bấm vào tia sét cũng gọi sét.
 */
export default function BoltArt({ blocked = 0, compact = false, className }: { blocked?: number; compact?: boolean; className?: string }) {
  const shake = useAnimationControls();
  const flash = useAnimationControls();
  const bolt = useAnimationControls();
  const [strikes, setStrikes] = useState(0);
  const [landed, setLanded] = useState(false);
  const [checked, setChecked] = useState(0);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 16 });
  const sy = useSpring(my, { stiffness: 80, damping: 16 });
  const boltX = useTransform(sx, (v) => v * 14);
  const boltY = useTransform(sy, (v) => v * 10);
  const boltR = useTransform(sx, (v) => v * 4);
  const cardX = useTransform(sx, (v) => v * -18);
  const cardY = useTransform(sy, (v) => v * -12);

  const strike = async () => {
    setStrikes((n) => n + 1);
    flash.start({ opacity: [0, 0.95, 0.2, 0.7, 0], transition: { duration: 0.55, times: [0, 0.12, 0.3, 0.42, 1] } });
    bolt.start({ filter: ['brightness(1)', 'brightness(1.9) drop-shadow(0 0 22px #fff)', 'brightness(1.1)', 'brightness(1.6) drop-shadow(0 0 14px #FFBE9E)', 'brightness(1)'], transition: { duration: 0.6 } });
    shake.start({ x: [0, -9, 8, -6, 5, -3, 0], y: [0, 4, -3, 2, -1, 0], rotate: [0, -1.2, 1, -0.6, 0], transition: { duration: 0.5 } });
  };

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = setTimeout(async () => {
      await bolt.start({ y: 0, rotate: 0, scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 260, damping: 13 } });
      setLanded(true);
      if (!reduce) strike();
    }, 350);
    const t = reduce ? undefined : setInterval(strike, 6500);
    return () => { clearTimeout(t0); if (t) clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setInterval(() => setChecked((c) => (c + 1) % 4), 1300);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className={clsx('relative mx-auto aspect-square w-full select-none', compact ? 'max-w-[380px]' : 'max-w-[540px]', className)}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseLeave={() => { mx.set(0); my.set(0); }}
    >
      <motion.div animate={shake} className="absolute inset-0">
        {/* quỹ đạo nét đứt quay chậm */}
        <div className="absolute inset-[3%] animate-spin-slow rounded-full border-[2.5px] border-dashed border-brand-500">
          <Star4 className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 text-brand-500" />
          <span className="absolute -bottom-2 left-[22%] h-3.5 w-3.5 rounded-full border-2 border-ink bg-peach" />
        </div>

        {/* sóng xung kích */}
        <AnimatePresence>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={`${strikes}-${i}`}
              className={clsx('absolute inset-[16%] rounded-full border-[3px]', i === 1 ? 'border-peach' : 'border-brand-500')}
              initial={{ scale: 0.75, opacity: strikes ? 0.9 : 0 }}
              animate={{ scale: 1.55 + i * 0.18, opacity: 0 }}
              transition={{ duration: 1 + i * 0.25, delay: i * 0.09, ease: 'easeOut' }}
            />
          ))}
        </AnimatePresence>

        {/* vòng tròn indigo */}
        <div className="absolute inset-[14%] overflow-hidden rounded-full border-2 border-ink bg-ink">
          <div className="absolute inset-[11%] rounded-full bg-[#3A3470]" />
          <motion.div animate={flash} initial={{ opacity: 0 }} className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, #fff 0%, #FFE6D8 35%, rgba(143,124,255,.4) 65%, transparent 75%)' }} />
          {[[18, 30], [72, 24], [80, 70], [26, 76], [50, 14]].map(([x, y], i) => (
            <Star4 key={i} className="absolute h-2.5 w-2.5 animate-twinkle text-white/80" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.6}s` }} />
          ))}
        </div>

        {/* tia sét */}
        <motion.div style={{ x: boltX, y: boltY, rotate: boltR }} className="absolute inset-0 grid place-items-center">
          <motion.button
            type="button"
            aria-label="Gọi sét"
            onClick={strike}
            initial={{ y: -340, rotate: -18, scale: 1.25, opacity: 0 }}
            animate={bolt}
            whileHover={{ scale: 1.04, rotate: -3 }}
            whileTap={{ scale: 0.94 }}
            className="relative h-[66%] cursor-pointer outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/bolt.webp" alt="Tia sét SurveySpark" className="h-full w-auto drop-shadow-[6px_6px_0_rgba(43,39,88,.55)]" draggable={false} />
          </motion.button>
        </motion.div>

        {/* lấp lánh quanh */}
        <Star4 className="absolute left-[6%] top-[14%] h-7 w-7 animate-twinkle text-brand-500" />
        <Star4 className="absolute right-[8%] top-[44%] h-5 w-5 animate-twinkle text-ink [animation-delay:1s]" />
        <Star4 className="absolute bottom-[10%] left-[18%] h-6 w-6 animate-twinkle text-peach [animation-delay:1.8s]" />
      </motion.div>

      {!compact && (
        <motion.div style={{ x: cardX, y: cardY }} className="pointer-events-none absolute inset-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: 12 }}
            animate={landed ? { opacity: 1, scale: 1, rotate: 3 } : {}}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.15 }}
            className="absolute right-[-2%] top-[5%] animate-float"
          >
            <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-4 py-3 shadow-sticker-lav">
              <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-ink bg-peach"><Zap className="h-5 w-5" fill="currentColor" /></span>
              <span className="text-sm"><b className="block">Điền khảo sát</b><span className="text-ink-mute">Nhận điểm ngay!</span></span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: -14 }}
            animate={landed ? { opacity: 1, scale: 1, rotate: -4 } : {}}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.3 }}
            className="absolute left-[-7%] top-[33%] animate-float-slow"
          >
            <div className="w-56 rounded-2xl border-2 border-ink bg-white p-3.5 shadow-sticker-lav">
              <p className="mb-2 text-sm font-extrabold">Khảo sát của bạn</p>
              {[1, 2, 3].map((n) => {
                const on = checked >= n;
                return (
                  <div key={n} className="mb-1.5 flex items-center gap-2 text-xs">
                    <motion.span animate={{ scale: on ? [1.35, 1] : 1 }} className={clsx('grid h-4 w-4 place-items-center rounded border-2 border-ink', on ? 'bg-brand-500 text-white' : 'bg-white')}>
                      {on && <Check className="h-3 w-3" strokeWidth={4} />}
                    </motion.span>
                    <span className={on ? 'font-semibold' : 'text-ink-mute'}>Câu {n}{on ? ' · Đã trả lời' : ''}</span>
                  </div>
                );
              })}
              <div className="mt-2 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-white">
                <motion.div className="h-full bg-peach" animate={{ width: `${(checked / 3) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: 10 }}
            animate={landed ? { opacity: 1, scale: 1, rotate: -2 } : {}}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.45 }}
            className="absolute bottom-[4%] right-[1%] animate-float [animation-delay:-3s]"
          >
            <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-4 py-3 shadow-sticker-lav">
              <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-ink bg-emerald-100 text-emerald-700"><ShieldCheck className="h-5 w-5" /></span>
              <span className="text-sm"><b className="block">{blocked.toLocaleString('vi-VN')} phiếu rác</b><span className="text-ink-mute">đã bị chặn tự động</span></span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
