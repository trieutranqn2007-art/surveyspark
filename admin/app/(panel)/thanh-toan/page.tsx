import Link from 'next/link';
import { readDB } from '@/lib/db';
import { PageTitle, Card, Badge, Tabs, Empty, Avatar, FilterBar, paginate, Pager } from '@/components/ui';
import { PayBadge } from '@/components/StatusBadges';
import { ActionForm, Submit } from '@/components/ActionForm';
import { purchaseAction } from '@/app/actions';
import { vnd, dt, ago } from '@/lib/format';
import { BANK } from '@/lib/shared/rules';

type SP = { tab?: string; q?: string; page?: string };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await readDB();
  const all = Object.values(db.purchases).sort((a, b) => (b.claimedAt ?? b.at) - (a.claimedAt ?? a.at));
  const tab = sp.tab ?? 'claimed';
  const q = (sp.q ?? '').toLowerCase().trim();
  const claimed = all.filter((p) => p.status === 'claimed').sort((a, b) => (a.claimedAt ?? 0) - (b.claimedAt ?? 0));
  let rows = tab === 'all' ? all : all.filter((p) => p.status === tab);
  if (q) rows = rows.filter((p) => [p.ref, p.pack, db.users[p.userId]?.name, db.users[p.userId]?.email].join(' ').toLowerCase().includes(q));
  const pg = paginate(rows, Number(sp.page));
  const cnt = (s: string) => all.filter((p) => p.status === s).length;

  return (
    <>
      <PageTitle title="Duyệt thanh toán" sub={<>Đối chiếu sao kê {BANK.bankName} <b>{BANK.account}</b> ({BANK.holder}): đúng <b>số tiền</b> và <b>nội dung chuyển khoản</b> thì bấm Duyệt. Người mua nhận điểm ngay và được email báo.</>}
        right={<a className="btn" href="/api/export?type=purchases">⬇ Xuất CSV</a>} />
      <Tabs base="/thanh-toan" active={tab} params={{ q: sp.q }} items={[
        { key: 'claimed', label: 'Chờ duyệt', count: claimed.length },
        { key: 'pending', label: 'Chưa chuyển khoản', count: cnt('pending') },
        { key: 'approved', label: 'Đã duyệt', count: cnt('approved') },
        { key: 'rejected', label: 'Từ chối', count: cnt('rejected') },
        { key: 'cancelled', label: 'Đã huỷ', count: cnt('cancelled') },
        { key: 'all', label: 'Tất cả', count: all.length },
      ]} />

      {tab === 'claimed' ? (
        claimed.length ? (
          <div className="grid gap-3 xl:grid-cols-2">
            {claimed.map((p) => {
              const u = db.users[p.userId];
              const wait = Date.now() - (p.claimedAt ?? p.at);
              return (
                <div key={p.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={u?.name ?? '?'} hue={u?.avatarHue} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><Link href={`/nguoi-dung/${p.userId}`} className="font-bold hover:underline">{u?.name ?? '—'}</Link><span className="text-[12px] text-ink-mute">{u?.email}</span></div>
                      <div className="text-[12px] text-ink-mute">Báo đã chuyển {ago(p.claimedAt)} {wait > 12 * 3600_000 && <Badge tone="warn">Chờ lâu</Badge>}</div>
                    </div>
                    <div className="text-right"><div className="text-[20px] font-bold">{vnd(p.price)}</div><div className="text-[12px] text-ink-mute">{p.pack}</div></div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-brand-50 p-3 text-[12px]">
                    <div><div className="text-ink-mute">Nội dung CK</div><div className="font-mono text-[15px] font-bold tracking-wider">{p.ref}</div></div>
                    <div><div className="text-ink-mute">Nhận được</div><div className="font-semibold">+{p.points} điểm{p.premiumDays ? ` · ${p.premiumDays} ngày Premium` : ''}</div></div>
                    <div><div className="text-ink-mute">Tạo đơn</div><div className="font-semibold">{dt(p.at)}</div></div>
                  </div>
                  <ActionForm action={purchaseAction} className="mt-3">
                    <input type="hidden" name="id" value={p.id} />
                    <div className="flex flex-wrap gap-2">
                      <Submit value="approved" className="btn-good" confirm={`Xác nhận đã nhận ${vnd(p.price)} với nội dung ${p.ref}?`}>✓ Đã nhận tiền, duyệt</Submit>
                      <input name="note" placeholder="Lý do nếu từ chối" className="input min-w-[160px] flex-1" />
                      <Submit value="rejected" className="btn-bad" confirm="Từ chối đơn này? Người mua sẽ được báo kèm lý do.">Từ chối</Submit>
                    </div>
                  </ActionForm>
                </div>
              );
            })}
          </div>
        ) : <Card><Empty>Không có thanh toán nào đang chờ. 🎉</Empty></Card>
      ) : (
        <>
          <FilterBar>
            <input type="hidden" name="tab" value={tab} />
            <input name="q" defaultValue={sp.q} placeholder="Tìm mã CK, gói, người mua…" className="input max-w-sm" />
            <button className="btn btn-primary">Tìm</button>
          </FilterBar>
          <Card pad={false}>
            {pg.rows.length ? (
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Mã CK</th><th>Người mua</th><th>Gói</th><th className="text-right">Số tiền</th><th>Trạng thái</th><th>Tạo đơn</th><th>Xử lý</th><th></th></tr></thead>
                  <tbody>
                    {pg.rows.map((p) => (
                      <tr key={p.id}>
                        <td><code className="text-[12px] font-bold">{p.ref}</code></td>
                        <td><Link className="link" href={`/nguoi-dung/${p.userId}`}>{db.users[p.userId]?.name ?? '—'}</Link></td>
                        <td>{p.pack}</td>
                        <td className="text-right font-semibold">{vnd(p.price)}</td>
                        <td><PayBadge s={p.status} /></td>
                        <td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(p.at)}</td>
                        <td className="text-[12px] text-ink-mute">{p.decidedAt ? <>{dt(p.decidedAt)} · {p.decidedBy === 'email' ? 'qua email' : db.users[p.decidedBy ?? '']?.name ?? ''}{p.note && <div className="text-ink-soft">{p.note}</div>}</> : '—'}</td>
                        <td>{p.status === 'pending' && (
                          <ActionForm action={purchaseAction}><input type="hidden" name="id" value={p.id} /><Submit value="approved" confirm={`Người mua chưa bấm "đã chuyển". Bạn chắc chắn đã nhận ${vnd(p.price)} với nội dung ${p.ref}?`}>Duyệt</Submit></ActionForm>
                        )}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty>Không có đơn nào.</Empty>}
            <Pager {...pg} base="/thanh-toan" params={{ tab, q: sp.q }} />
          </Card>
        </>
      )}
    </>
  );
}
