import Link from 'next/link';
import { readDB } from '@/lib/db';
import { surveyCounts } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, FilterBar, Tabs, paginate, Pager, Empty } from '@/components/ui';
import { SurveyBadge } from '@/components/StatusBadges';
import { ago, day } from '@/lib/format';

type SP = { q?: string; tab?: string; field?: string; page?: string };

export default async function SurveysPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await readDB();
  const all = Object.values(db.surveys);
  const tab = sp.tab ?? 'all';
  const q = (sp.q ?? '').toLowerCase().trim();
  const fields = [...new Set(all.map((s) => s.field))].sort();
  let rows = all.filter((s) => (tab === 'all' ? true : tab === 'reported' ? s.reports.length > 0 : s.status === tab));
  if (sp.field) rows = rows.filter((s) => s.field === sp.field);
  if (q) rows = rows.filter((s) => [s.title, s.description, s.id, db.users[s.ownerId]?.name, db.users[s.ownerId]?.email].join(' ').toLowerCase().includes(q));
  rows.sort((a, b) => b.createdAt - a.createdAt);
  const pg = paginate(rows, Number(sp.page));
  const count = (st: string) => all.filter((s) => s.status === st).length;

  return (
    <>
      <PageTitle title="Khảo sát" sub="Mọi khảo sát trên SurveySpark. Bấm vào để xem phiếu, sửa thông tin, ẩn hoặc đóng." right={<a className="btn" href="/api/export?type=surveys">⬇ Xuất CSV</a>} />
      <Tabs base="/khao-sat" active={tab} params={{ q: sp.q, field: sp.field }} items={[
        { key: 'all', label: 'Tất cả', count: all.length },
        { key: 'active', label: 'Đang chạy', count: count('active') },
        { key: 'paused', label: 'Tạm dừng', count: count('paused') },
        { key: 'hidden', label: 'Bị ẩn', count: count('hidden') },
        { key: 'closed', label: 'Đã đóng', count: count('closed') },
        { key: 'reported', label: 'Bị báo cáo', count: all.filter((s) => s.reports.length).length },
      ]} />
      <FilterBar>
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={sp.q} placeholder="Tìm tiêu đề, chủ form, mã…" className="input max-w-sm" />
        <select name="field" defaultValue={sp.field ?? ''} className="input w-auto">
          <option value="">Mọi lĩnh vực</option>
          {fields.map((f) => <option key={f}>{f}</option>)}
        </select>
        <button className="btn btn-primary">Lọc</button>
      </FilterBar>
      <Card pad={false}>
        {pg.rows.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Khảo sát</th><th>Chủ form</th><th>Trạng thái</th><th className="text-right">Thưởng</th><th>Tiến độ</th><th className="text-right">Chờ duyệt</th><th>Tạo</th></tr></thead>
              <tbody>
                {pg.rows.map((s) => {
                  const c = surveyCounts(db, s.id);
                  const o = db.users[s.ownerId];
                  return (
                    <tr key={s.id}>
                      <td className="max-w-[340px]">
                        <Link href={`/khao-sat/${s.id}`} className="font-semibold hover:underline">{s.title}</Link>
                        <div className="mt-0.5 flex flex-wrap gap-1"><Badge>{s.field}</Badge>{s.screen && <Badge tone="brand">Có sàng lọc</Badge>}{(s.boostedUntil ?? 0) > Date.now() && <Badge tone="peach">Đang đẩy</Badge>}{s.reports.length > 0 && <Badge tone="bad">{s.reports.length} báo cáo</Badge>}</div>
                      </td>
                      <td>{o ? <Link className="link" href={`/nguoi-dung/${o.id}`}>{o.name}</Link> : '—'}</td>
                      <td><SurveyBadge s={s.status} /></td>
                      <td className="text-right">{s.reward}</td>
                      <td className="min-w-[130px]">
                        <div className="text-[12px]"><b>{c.approved}</b> / {s.target}</div>
                        <div className="mt-1 h-1.5 rounded-full bg-ink/[.06]"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.min(100, (c.approved / s.target) * 100)}%` }} /></div>
                      </td>
                      <td className="text-right">{c.pending || ''}</td>
                      <td className="whitespace-nowrap text-[12px] text-ink-mute" title={day(s.createdAt)}>{ago(s.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty>Không có khảo sát nào khớp bộ lọc.</Empty>}
        <Pager {...pg} base="/khao-sat" params={{ q: sp.q, tab, field: sp.field }} />
      </Card>
    </>
  );
}
