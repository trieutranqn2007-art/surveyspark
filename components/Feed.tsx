'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal } from 'lucide-react';
import clsx from 'clsx';
import SurveyCard, { type CardData } from './SurveyCard';
import { FIELDS } from '@/lib/rules';

export default function Feed({ cards }: { cards: CardData[] }) {
  const [q, setQ] = useState('');
  const [field, setField] = useState('Tất cả');
  const [onlyMatch, setOnlyMatch] = useState(false);
  const [sort, setSort] = useState<'new' | 'reward' | 'short'>('new');
  const list = useMemo(() => {
    let l = cards.filter((c) => (field === 'Tất cả' || c.field === field) && (!onlyMatch || (c.matches && !c.done)) && (c.title + c.description).toLowerCase().includes(q.toLowerCase()));
    if (sort === 'reward') l = [...l].sort((a, b) => b.reward - a.reward);
    if (sort === 'short') l = [...l].sort((a, b) => a.estMinutes - b.estMinutes);
    return l;
  }, [cards, q, field, onlyMatch, sort]);

  return (
    <>
      <div className="glass mb-8 flex flex-col gap-3 rounded-[1.75rem] p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo chủ đề, từ khoá…" className="input rounded-full border-transparent bg-white/90 pl-12" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="ml-2 h-4 w-4 text-ink-mute" />
          <select value={sort} onChange={(e) => setSort(e.target.value as never)} className="input w-auto rounded-full py-2.5">
            <option value="new">Mới nhất</option>
            <option value="reward">Điểm cao nhất</option>
            <option value="short">Ngắn nhất</option>
          </select>
          <button onClick={() => setOnlyMatch((v) => !v)} className={clsx('btn rounded-full py-2.5', onlyMatch ? 'bg-brand-600 text-white' : 'bg-white/90 text-ink')}>
            Chỉ form phù hợp với tôi
          </button>
        </div>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {['Tất cả', ...FIELDS].map((f) => (
          <button key={f} onClick={() => setField(f)} className="relative shrink-0 rounded-full px-4 py-2 text-sm font-medium">
            {field === f && <motion.span layoutId="field-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-600 to-pink-500 shadow-glow" />}
            <span className={clsx('relative', field === f ? 'text-white' : 'text-ink-soft')}>{f}</span>
          </button>
        ))}
      </div>
      <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((c, i) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}>
              <SurveyCard s={c} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && (
        <div className="card mx-auto max-w-md text-center">
          <p className="text-4xl">🔭</p>
          <p className="mt-2 font-bold">Chưa có khảo sát phù hợp</p>
          <p className="text-sm text-ink-soft">Hãy thử bộ lọc khác hoặc quay lại sau nhé.</p>
        </div>
      )}
    </>
  );
}
