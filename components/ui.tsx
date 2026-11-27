'use client';

import { motion, useInView, useMotionValue, useSpring, animate } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';

export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5136D6" />
          <stop offset=".55" stopColor="#7B61FF" />
          <stop offset="1" stopColor="#E455C5" />
        </linearGradient>
      </defs>
      <path d="M24 2c1.6 9.4 5.4 15.8 22 22-16.6 6.2-20.4 12.6-22 22-1.6-9.4-5.4-15.8-22-22C18.6 17.8 22.4 11.4 24 2z" fill="url(#lg)" />
      <path d="M40 4c.5 2.6 1.4 3.6 4 4-2.6.5-3.5 1.4-4 4-.5-2.6-1.4-3.5-4-4 2.6-.4 3.5-1.4 4-4z" fill="#E455C5" opacity=".8" />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="flex items-center gap-2">
      <Logo />
      <span className="text-[1.4rem] font-extrabold tracking-tight">
        Survey<span className="text-gradient">Spark</span>
      </span>
    </span>
  );
}

export function Star4({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path d="M12 0c.9 6.4 3.6 9.1 12 12-8.4 2.9-11.1 5.6-12 12-.9-6.4-3.6-9.1-12-12C8.4 9.1 11.1 6.4 12 0z" fill="currentColor" />
    </svg>
  );
}

/** deterministic sparkles background */
export function Sparkles({ count = 18, className = '' }: { count?: number; className?: string }) {
  const items = Array.from({ length: count }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 999 + n * 77) + 1) / 2);
    return { left: r(1) * 100, top: r(2) * 100, size: 8 + r(3) * 16, delay: r(4) * 4, color: ['#B7A9FF', '#F178D6', '#FCD34D', '#9883FF'][i % 4] };
  });
  return (
    <div className={clsx('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {items.map((s, i) => (
        <Star4
          key={i}
          className="absolute animate-twinkle"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, color: s.color, animationDelay: `${s.delay}s` }}
        />
      ))}
    </div>
  );
}

export function Reveal({ children, delay = 0, className, y = 24 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v.toLocaleString('vi-VN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useSpring(useMotionValue(0), { stiffness: 150, damping: 15 });
  const ry = useSpring(useMotionValue(0), { stiffness: 150, damping: 15 });
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
      }}
      onMouseLeave={() => { rx.set(0); ry.set(0); }}
    >
      {children}
    </motion.div>
  );
}

export function Avatar({ name, hue, size = 40 }: { name: string; hue: number; size?: number }) {
  const initials = name.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white shadow-md"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 85% 65%), hsl(${(hue + 50) % 360} 80% 58%))` }}
    >
      {initials || '?'}
    </span>
  );
}

export function Alert({ tone = 'bad', children }: { tone?: 'bad' | 'good' | 'warn' | 'info'; children: ReactNode }) {
  const c = { bad: 'bg-rose-50 text-rose-700 border-rose-200', good: 'bg-emerald-50 text-emerald-700 border-emerald-200', warn: 'bg-amber-50 text-amber-800 border-amber-200', info: 'bg-brand-50 text-brand-800 border-brand-200' }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={clsx('rounded-2xl border px-4 py-3 text-sm', c)}>
      {children}
    </motion.div>
  );
}

export function PageHeader({ eyebrow, title, sub, children }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <Reveal>
        {eyebrow && (
          <span className="glass mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-brand-700">
            <Star4 className="h-3 w-3 text-pink-500" /> {eyebrow}
          </span>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-ink-soft">{sub}</p>}
      </Reveal>
      {children}
    </div>
  );
}

export function RepBar({ value }: { value: number }) {
  const color = value >= 85 ? 'from-brand-500 to-pink-500' : value >= 60 ? 'from-emerald-400 to-teal-500' : value >= 30 ? 'from-amber-400 to-orange-500' : 'from-rose-500 to-red-600';
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-100">
      <motion.div className={clsx('h-full rounded-full bg-gradient-to-r', color)} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}
