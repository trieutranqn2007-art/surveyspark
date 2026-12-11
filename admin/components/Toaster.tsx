'use client';
import { useEffect, useState } from 'react';
import clsx from 'clsx';

type T = { ok: boolean; msg: string; at?: number };

export default function Toaster() {
  const [items, setItems] = useState<(T & { k: number })[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const t = (e as CustomEvent<T>).detail;
      const k = Math.random();
      setItems((x) => [...x.slice(-3), { ...t, k }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.k !== k)), t.ok ? 4000 : 7000);
    };
    window.addEventListener('admin-toast', on);
    return () => window.removeEventListener('admin-toast', on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[340px] flex-col gap-2">
      {items.map((t) => (
        <div key={t.k} className={clsx('pointer-events-auto rounded-xl border px-4 py-3 text-[13px] font-semibold shadow-soft', t.ok ? 'border-emerald-200 bg-white text-emerald-700' : 'border-rose-200 bg-white text-rose-700')}>
          {t.ok ? '✓ ' : '⚠ '}{t.msg}
        </div>
      ))}
    </div>
  );
}
