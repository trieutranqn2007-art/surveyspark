'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { Crown } from 'lucide-react';
import { Avatar } from './ui';

type E = { id: string; name: string; school: string; hue: number; score: number; rep: number; tier: { name: string; emoji: string }; me: boolean };

export default function Leaderboard({ boards }: { boards: Record<'week' | 'all' | 'rep', E[]> }) {
  const [k, setK] = useState<'week' | 'all' | 'rep'>('week');
  const list = boards[k];
  const unit = k === 'rep' ? 'uy tín' : 'phiếu';
  const podium = [list[1], list[0], list[2]];
  return (
    <>
      <div className="glass mx-auto mb-10 flex w-fit gap-1 rounded-full p-1.5">
        {([['week', 'Tuần này'], ['all', 'Mọi thời điểm'], ['rep', 'Uy tín cao nhất']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setK(v)} className="relative rounded-full px-5 py-2.5 text-sm font-semibold">
            {k === v && <motion.span layoutId="lb" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-600 to-pink-500 shadow-glow" />}
            <span className={clsx('relative', k === v ? 'text-white' : 'text-ink-soft')}>{l}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={k} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.35 }}>
          {list.length === 0 ? (
            <div className="card py-16 text-center"><p className="text-5xl">🏆</p><p className="mt-3 font-bold">Chưa có ai trên bảng</p><p className="text-ink-soft">Hãy là người đầu tiên!</p></div>
          ) : (
            <>
              <div className="mb-10 grid grid-cols-3 items-end gap-3 md:gap-6">
                {podium.map((e, i) => {
                  const rank = [2, 1, 3][i];
                  const h = ['h-28', 'h-40', 'h-20'][i];
                  return (
                    <div key={i} className="flex flex-col items-center">
                      {e && (
                        <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + (rank - 1) * 0.15, type: 'spring' }} className="mb-3 flex flex-col items-center text-center">
                          {rank === 1 && <Crown className="mb-1 h-8 w-8 animate-float text-amber-400" fill="currentColor" />}
                          <Avatar name={e.name} hue={e.hue} size={rank === 1 ? 84 : 64} />
                          <p className="mt-2 line-clamp-1 font-bold">{e.name}</p>
                          <p className="text-sm text-ink-mute">{e.score} {unit}</p>
                        </motion.div>
                      )}
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} transition={{ delay: 0.1 * i, duration: 0.6 }} className={clsx('w-full overflow-hidden rounded-t-3xl', h, rank === 1 ? 'bg-gradient-to-b from-amber-300 to-amber-400' : rank === 2 ? 'bg-gradient-to-b from-slate-200 to-slate-300' : 'bg-gradient-to-b from-orange-200 to-orange-300')}>
                        <p className="pt-3 text-center text-3xl font-extrabold text-white drop-shadow">{rank}</p>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
              <div className="card p-2">
                {list.slice(3).map((e, i) => (
                  <motion.div key={e.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className={clsx('flex items-center gap-4 rounded-2xl px-4 py-3', e.me && 'bg-brand-50 ring-1 ring-brand-200')}>
                    <span className="w-6 text-center font-extrabold text-ink-mute">{i + 4}</span>
                    <Avatar name={e.name} hue={e.hue} size={40} />
                    <div className="flex-1"><p className="font-semibold">{e.name} {e.me && <span className="text-xs text-brand-600">(bạn)</span>}</p><p className="text-xs text-ink-mute">{e.school} · {e.tier.emoji} {e.tier.name}</p></div>
                    <b>{e.score} <span className="text-xs font-normal text-ink-mute">{unit}</span></b>
                  </motion.div>
                ))}
                {list.length <= 3 && <p className="p-4 text-center text-sm text-ink-mute">Còn nhiều chỗ trống trên bảng xếp hạng đấy!</p>}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
