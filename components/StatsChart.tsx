'use client';

import { motion } from 'motion/react';
import { useState } from 'react';

export default function StatsChart({ days }: { days: { d: string; n: number; b: number }[] }) {
  const max = Math.max(4, ...days.map((d) => d.n + d.b));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Phiếu theo ngày (14 ngày gần nhất)</h3>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> Hợp lệ</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-300" /> Bị chặn</span>
        </div>
      </div>
      <div className="mt-6 flex h-56 items-end gap-1.5 sm:gap-2.5">
        {days.map((d, i) => (
          <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && (
              <div className="absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-xs text-white shadow-lg">
                {d.d}: {d.n} hợp lệ · {d.b} bị chặn
              </div>
            )}
            <div className="flex w-full flex-1 flex-col justify-end gap-[2px]">
              <motion.div className="w-full rounded-t-md bg-rose-300" initial={{ height: 0 }} whileInView={{ height: `${(d.b / max) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.03, duration: 0.6 }} />
              <motion.div className="w-full rounded-t-md bg-gradient-to-t from-brand-600 to-pink-400" initial={{ height: 0 }} whileInView={{ height: `${(d.n / max) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.03, duration: 0.8 }} />
            </div>
            <span className="mt-2 text-[10px] text-ink-mute">{d.d}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
