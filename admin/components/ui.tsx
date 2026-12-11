import clsx from 'clsx';
import Link from 'next/link';

export function PageTitle({ title, sub, right }: { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-[13px] text-ink-mute">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Card({ title, right, children, className, pad = true }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={clsx('card', className)}>
      {(title || right) && (
        <div className="flex items-center justify-between gap-2 border-b border-ink/[.07] px-4 py-3">
          <h2 className="text-[14px] font-bold">{title}</h2>
          {right}
        </div>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

const TONES = {
  ink: 'bg-ink text-white',
  brand: 'bg-brand-100 text-brand-800',
  peach: 'bg-peach-100 text-peach-600',
  good: 'bg-emerald-50 text-emerald-700',
  warn: 'bg-amber-50 text-amber-700',
  bad: 'bg-rose-50 text-rose-700',
  mute: 'bg-ink/[.06] text-ink-soft',
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = 'mute', children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={clsx('inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold', TONES[tone])}>{children}</span>;
}

export function Stat({ label, value, sub, tone, href, icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: 'good' | 'bad' | 'mute'; href?: string; icon?: React.ReactNode }) {
  const body = (
    <div className={clsx('card h-full p-4', href && 'transition hover:-translate-y-0.5 hover:border-brand-300')}>
      <div className="flex items-center justify-between text-[12px] font-semibold text-ink-mute">
        {label}
        {icon && <span className="text-brand-500">{icon}</span>}
      </div>
      <div className="mt-1.5 text-[24px] font-bold tracking-tight">{value}</div>
      {sub && <div className={clsx('mt-0.5 text-[12px]', tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-rose-600' : 'text-ink-mute')}>{sub}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Avatar({ name, hue = 260, size = 28 }: { name: string; hue?: number; size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${hue} 60% 62%)` }}>
      {(name || '?').trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-10 text-center text-[13px] text-ink-mute">{children}</div>;
}

/** Thanh lọc dạng GET: giữ trạng thái trên URL nên có thể chia sẻ / quay lại. */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return <form className="mb-3 flex flex-wrap items-end gap-2" method="get">{children}</form>;
}

export function Tabs({ items, active, base, params = {} }: { items: { key: string; label: string; count?: number }[]; active: string; base: string; params?: Record<string, string | undefined> }) {
  return (
    <div className="mb-3 flex flex-wrap gap-1 rounded-xl bg-ink/[.05] p-1">
      {items.map((t) => {
        const q = new URLSearchParams(Object.entries({ ...params, tab: t.key }).filter(([, v]) => v) as [string, string][]);
        return (
          <Link key={t.key} href={`${base}?${q}`} className={clsx('rounded-lg px-3 py-1.5 text-[13px] font-semibold transition', active === t.key ? 'bg-white text-ink shadow-soft' : 'text-ink-mute hover:text-ink')}>
            {t.label}
            {t.count !== undefined && <span className={clsx('ml-1.5 rounded px-1 text-[11px]', active === t.key ? 'bg-brand-100 text-brand-800' : 'bg-ink/[.07]')}>{t.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export const PER_PAGE = 25;
export function paginate<T>(rows: T[], page: number) {
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const p = Math.min(Math.max(1, page || 1), pages);
  return { rows: rows.slice((p - 1) * PER_PAGE, p * PER_PAGE), page: p, pages, total: rows.length };
}
export function Pager({ page, pages, total, base, params }: { page: number; pages: number; total: number; base: string; params: Record<string, string | undefined> }) {
  const href = (p: number) => `${base}?${new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;
  return (
    <div className="flex items-center justify-between border-t border-ink/[.07] px-4 py-2.5 text-[12px] text-ink-mute">
      <span>{total.toLocaleString('vi-VN')} dòng · trang {page}/{pages}</span>
      <div className="flex gap-1.5">
        {page > 1 ? <Link className="btn" href={href(page - 1)}>← Trước</Link> : <span className="btn opacity-40">← Trước</span>}
        {page < pages ? <Link className="btn" href={href(page + 1)}>Sau →</Link> : <span className="btn opacity-40">Sau →</span>}
      </div>
    </div>
  );
}

export function KV({ rows }: { rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,auto)_1fr] gap-x-4 gap-y-2 text-[13px]">
      {rows.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-ink-mute">{k}</dt>
          <dd className="min-w-0 break-words font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
