import type { ReactNode } from 'react';
import { Reveal } from '@/components/ui';

export type DocSection = { t: string; items: ReactNode[] };

export default function DocSections({ sections }: { sections: DocSection[] }) {
  return (
    <div className="space-y-4">
      {sections.map((s, i) => (
        <Reveal key={s.t} delay={Math.min(i, 6) * 0.04}>
          <section className="card" id={`muc-${i + 1}`}>
            <h2 className="text-lg font-bold">{s.t}</h2>
            <ul className="mt-3 space-y-2 text-ink-soft">
              {s.items.map((x, k) => <li key={k} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /><span>{x}</span></li>)}
            </ul>
          </section>
        </Reveal>
      ))}
    </div>
  );
}
