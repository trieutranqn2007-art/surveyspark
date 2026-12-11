import Link from 'next/link';
import { readDB } from '@/lib/db';
import { deviceGroups, userFlags } from '@/lib/stats';
import { isLocked, isPremium, tier } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, Avatar, FilterBar, Tabs, paginate, Pager, Empty } from '@/components/ui';
import { num, day, ago } from '@/lib/format';

type SP = { q?: string; tab?: string; sort?: string; page?: string };

export default async function UsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await readDB();
  const dm = deviceGroups(db);
  const all = Object.values(db.users).filter((u) => !u.deletedAt);
  const q = (sp.q ?? '').toLowerCase().trim();
  const tab = sp.tab ?? 'all';
  const buyers = new Set(Object.values(db.purchases).filter((p) => p.status === 'approved').map((p) => p.userId));
  const flagged = (u: (typeof all)[0]) => userFlags(db, u, dm).length > 0;
  const tabs: Record<string, (u: (typeof all)[0]) => boolean> = {
    all: () => true,
    premium: isPremium,
    buyers: (u) => buyers.has(u.id),
    flagged,
    locked: (u) => isLocked(u) || !!u.banned,
    unverified: (u) => !u.emailVerified,
    admin: (u) => u.role === 'admin',
  };
  const sorts: Record<string, (a: (typeof all)[0], b: (typeof all)[0]) => number> = {
    new: (a, b) => b.createdAt - a.createdAt,
    points: (a, b) => b.points - a.points,
    rep: (a, b) => a.reputation - b.reputation,
    active: (a, b) => b.approvedCount - a.approvedCount,
  };
  let rows = all.filter(tabs[tab] ?? tabs.all);
  if (q) rows = rows.filter((u) => [u.name, u.email, u.school, u.major, u.id, u.refCode ?? ''].join(' ').toLowerCase().includes(q));
  rows.sort(sorts[sp.sort ?? 'new'] ?? sorts.new);
  const pg = paginate(rows, Number(sp.page));
  const ownCount = new Map<string, number>();
  for (const s of Object.values(db.surveys)) ownCount.set(s.ownerId, (ownCount.get(s.ownerId) ?? 0) + 1);

  return (
    <>
      <PageTitle title="Người dùng" sub="Tìm, xem hồ sơ và xử lý tài khoản. Bấm vào một người để xem chi tiết và thao tác." right={<a className="btn" href="/api/export?type=users">⬇ Xuất CSV</a>} />
      <Tabs base="/nguoi-dung" active={tab} params={{ q: sp.q, sort: sp.sort }} items={[
        { key: 'all', label: 'Tất cả', count: all.length },
        { key: 'premium', label: 'Premium', count: all.filter(isPremium).length },
        { key: 'buyers', label: 'Đã mua gói', count: all.filter((u) => buyers.has(u.id)).length },
        { key: 'flagged', label: 'Có cờ rủi ro', count: all.filter(flagged).length },
        { key: 'locked', label: 'Khoá / đình chỉ', count: all.filter(tabs.locked).length },
        { key: 'unverified', label: 'Chưa xác nhận email', count: all.filter(tabs.unverified).length },
        { key: 'admin', label: 'Admin', count: all.filter(tabs.admin).length },
      ]} />
      <FilterBar>
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={sp.q} placeholder="Tìm tên, email, trường, ngành, mã mời…" className="input max-w-sm" />
        <select name="sort" defaultValue={sp.sort ?? 'new'} className="input w-auto">
          <option value="new">Mới đăng ký</option>
          <option value="points">Nhiều điểm nhất</option>
          <option value="rep">Uy tín thấp nhất</option>
          <option value="active">Điền nhiều nhất</option>
        </select>
        <button className="btn btn-primary">Lọc</button>
        {(q || sp.sort) && <Link href={`/nguoi-dung?tab=${tab}`} className="btn">Xoá lọc</Link>}
      </FilterBar>
      <Card pad={false}>
        {pg.rows.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Người dùng</th><th>Trường · ngành</th><th className="text-right">Điểm</th><th>Uy tín</th><th className="text-right">Phiếu hợp lệ / loại</th><th className="text-right">Khảo sát</th><th>Trạng thái</th><th>Đăng ký</th></tr></thead>
              <tbody>
                {pg.rows.map((u) => {
                  const fl = userFlags(db, u, dm);
                  const t = tier(u.reputation);
                  return (
                    <tr key={u.id}>
                      <td>
                        <Link href={`/nguoi-dung/${u.id}`} className="flex items-center gap-2.5">
                          <Avatar name={u.name} hue={u.avatarHue} />
                          <span className="min-w-0"><span className="block font-semibold hover:underline">{u.name}</span><span className="block text-[12px] text-ink-mute">{u.email}</span></span>
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate text-[12px] text-ink-soft">{u.school}<br />{u.major} · năm {u.year}</td>
                      <td className="text-right font-semibold">{num(u.points)}</td>
                      <td><span title={t.name}>{t.emoji} {u.reputation}</span></td>
                      <td className="text-right">{u.approvedCount} / <span className={u.rejectedCount ? 'text-rose-600' : ''}>{u.rejectedCount}</span></td>
                      <td className="text-right">{ownCount.get(u.id) ?? 0}</td>
                      <td>
                        <div className="flex max-w-[240px] flex-wrap gap-1">
                          {u.role === 'admin' && <Badge tone="ink">Admin</Badge>}
                          {isPremium(u) && <Badge tone="brand">Premium</Badge>}
                          {!u.emailVerified && <Badge>Chưa xác nhận</Badge>}
                          {fl.map((f) => <Badge key={f} tone={f === 'Đình chỉ' ? 'bad' : 'warn'}>{f}</Badge>)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[12px] text-ink-mute" title={day(u.createdAt)}>{ago(u.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty>Không có người dùng nào khớp bộ lọc.</Empty>}
        <Pager {...pg} base="/nguoi-dung" params={{ q: sp.q, tab, sort: sp.sort }} />
      </Card>
    </>
  );
}
