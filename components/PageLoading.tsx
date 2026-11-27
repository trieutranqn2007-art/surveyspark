import { Logo } from './ui';

/** Hiện ngay khi bấm chuyển trang, trong lúc máy chủ chuẩn bị dữ liệu. */
export default function PageLoading() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10" aria-busy="true" aria-label="Đang tải">
      <div className="mb-8 flex items-center gap-3">
        <Logo className="h-8 w-8 animate-spin [animation-duration:1.4s]" />
        <div className="h-8 w-64 animate-pulse rounded-xl bg-brand-100/80" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card space-y-3" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="h-5 w-20 animate-pulse rounded-full bg-brand-100" />
            <div className="h-5 w-4/5 animate-pulse rounded-lg bg-brand-100/80" />
            <div className="h-4 w-full animate-pulse rounded-lg bg-brand-50" />
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-brand-50" />
            <div className="h-2 w-full animate-pulse rounded-full bg-brand-100/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
