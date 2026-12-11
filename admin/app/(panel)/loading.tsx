export default function Loading() {
  return <div className="animate-pulse space-y-4"><div className="h-7 w-48 rounded-lg bg-ink/[.07]" /><div className="grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-ink/[.05]" />)}</div><div className="h-64 rounded-2xl bg-ink/[.05]" /></div>;
}
