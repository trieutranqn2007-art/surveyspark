'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Clock, Coins, Flame, Users, CalendarClock, Lock } from 'lucide-react';
import clsx from 'clsx';

export type CardData = {
  id: string; title: string; description: string; field: string; estMinutes: number; reward: number;
  target: number; approved: number; boosted: boolean; deadline?: number; owner: string; matches: boolean; done?: string;
};

export default function SurveyCard({ s }: { s: CardData }) {
  const pct = Math.min(100, Math.round((s.approved / s.target) * 100));
  const daysLeft = s.deadline ? Math.ceil((s.deadline - Date.now()) / 86400000) : null;
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} className="h-full">
      <Link
        href={`/khao-sat/${s.id}`}
        className={clsx('glass shine group relative flex h-full flex-col rounded-[1.75rem] p-5 transition hover:shadow-glow', !s.matches && 'opacity-60')}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="chip bg-brand-50 text-brand-700">{s.field}</span>
          <div className="flex gap-1.5">
            {s.boosted && <span className="chip bg-gradient-to-r from-amber-400 to-pink-500 text-white"><Flame className="h-3 w-3" /> Nổi bật</span>}
            {s.done && <span className="chip bg-emerald-50 text-emerald-700">{s.done}</span>}
            {!s.matches && !s.done && <span className="chip bg-ink/5 text-ink-mute"><Lock className="h-3 w-3" /> Không khớp hồ sơ</span>}
          </div>
        </div>
        <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug transition group-hover:text-brand-700">{s.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{s.description}</p>
        <div className="mt-auto pt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-ink-mute">
            <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {s.approved}/{s.target} phiếu</span>
            {daysLeft !== null && <span className={clsx('flex items-center gap-1', daysLeft <= 2 && 'font-semibold text-rose-500')}><CalendarClock className="h-3.5 w-3.5" /> còn {daysLeft} ngày</span>}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-brand-100">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-pink-500" initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm text-ink-soft"><Clock className="h-4 w-4" /> ~{s.estMinutes} phút</span>
            <span className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-100 to-amber-50 px-3 py-1 text-sm font-extrabold text-amber-700 ring-1 ring-amber-200">
              <Coins className="h-4 w-4" /> +{s.reward}
            </span>
          </div>
          <p className="mt-3 truncate text-xs text-ink-mute">bởi {s.owner}</p>
        </div>
      </Link>
    </motion.div>
  );
}
