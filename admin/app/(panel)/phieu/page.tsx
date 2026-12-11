import { readDB } from '@/lib/db';
import { PageTitle, Card, FilterBar, Tabs, Empty } from '@/components/ui';
import ResponseTable from '@/components/ResponseTable';

type SP = { q?: string; tab?: string };

export default async function ResponsesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await readDB();
  const all = Object.values(db.responses);
  const tab = sp.tab ?? 'all';
  const q = (sp.q ?? '').toLowerCase().trim();
  const groups: Record<string, (s: string) => boolean> = {
    all: () => true, pending: (s) => s === 'pending', approved: (s) => s === 'approved', rejected: (s) => s === 'rejected' || s === 'auto_rejected', started: (s) => s === 'started', expired: (s) => s === 'expired',
  };
  let rows = all.filter((r) => (groups[tab] ?? groups.all)(r.status));
  if (q) rows = rows.filter((r) => [r.token, db.users[r.userId]?.name, db.users[r.userId]?.email, db.surveys[r.surveyId]?.title, db.users[r.ownerId]?.name].join(' ').toLowerCase().includes(q));
  rows.sort((a, b) => (b.submittedAt ?? b.startedAt) - (a.submittedAt ?? a.startedAt));
  const cnt = (k: string) => all.filter((r) => groups[k](r.status)).length;
  return (
    <>
      <PageTitle title="Phiếu điền" sub="Theo dõi mọi lượt điền. Phiếu chờ duyệt quá 72 giờ sẽ tự được duyệt; admin có thể duyệt hoặc loại thay chủ form khi cần." />
      <Tabs base="/phieu" active={tab} params={{ q: sp.q }} items={[
        { key: 'all', label: 'Tất cả', count: all.length }, { key: 'pending', label: 'Chờ duyệt', count: cnt('pending') }, { key: 'approved', label: 'Hợp lệ', count: cnt('approved') },
        { key: 'rejected', label: 'Bị loại', count: cnt('rejected') }, { key: 'started', label: 'Đang làm', count: cnt('started') }, { key: 'expired', label: 'Hết hạn', count: cnt('expired') },
      ]} />
      <FilterBar>
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={sp.q} placeholder="Tìm mã phiếu, người điền, khảo sát, chủ form…" className="input max-w-md" />
        <button className="btn btn-primary">Tìm</button>
      </FilterBar>
      <Card pad={false}>
        {rows.length ? <ResponseTable rows={rows.map((r) => ({ id: r.id, token: r.token, status: r.status, who: db.users[r.userId]?.name ?? '—', whoId: r.userId, survey: db.surveys[r.surveyId]?.title ?? '—', surveyId: r.surveyId, owner: db.users[r.ownerId]?.name, seconds: r.seconds, reward: r.reward, at: r.submittedAt ?? r.startedAt, reason: r.rejectReason || r.autoReason, dispute: r.dispute?.status }))} /> : <Empty>Không có phiếu nào.</Empty>}
      </Card>
    </>
  );
}
