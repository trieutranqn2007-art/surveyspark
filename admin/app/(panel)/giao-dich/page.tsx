import Link from 'next/link';
import { readDB } from '@/lib/db';
import { TX_LABEL } from '@/lib/stats';
import { PageTitle, Card, Badge, FilterBar, paginate, Pager, Empty } from '@/components/ui';
import { dt, num } from '@/lib/format';

type SP = { q?: string; kind?: string; dir?: string; page?: string };

export default async function LedgerPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await readDB();
  const q = (sp.q ?? '').toLowerCase().trim();
  let rows = [...db.txs].reverse();
  if (sp.kind) rows = rows.filter((t) => t.kind === sp.kind);
  if (sp.dir === 'in') rows = rows.filter((t) => t.amount > 0);
  if (sp.dir === 'out') rows = rows.filter((t) => t.amount < 0);
  if (q) rows = rows.filter((t) => [t.note, db.users[t.userId]?.name, db.users[t.userId]?.email].join(' ').toLowerCase().includes(q));
  const sumIn = rows.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const sumOut = rows.filter((t) => t.amount < 0).reduce((a, t) => a - t.amount, 0);
  const pg = paginate(rows, Number(sp.page));
  return (
    <>
      <PageTitle title="Sổ giao dịch điểm" sub="Mọi lần điểm của người dùng thay đổi, mới nhất ở trên. Dùng để tra soát khi có người hỏi “sao tôi bị trừ điểm”." right={<a className="btn" href="/api/export?type=txs">⬇ Xuất CSV</a>} />
      <FilterBar>
        <input name="q" defaultValue={sp.q} placeholder="Tìm người dùng hoặc nội dung…" className="input max-w-sm" />
        <select name="kind" defaultValue={sp.kind ?? ''} className="input w-auto">
          <option value="">Mọi loại</option>
          {Object.entries(TX_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="dir" defaultValue={sp.dir ?? ''} className="input w-auto">
          <option value="">Cộng và trừ</option><option value="in">Chỉ cộng</option><option value="out">Chỉ trừ</option>
        </select>
        <button className="btn btn-primary">Lọc</button>
        <span className="ml-auto text-[12px] text-ink-mute">Trong bộ lọc: <b className="text-emerald-600">+{num(sumIn)}</b> · <b className="text-rose-600">−{num(sumOut)}</b></span>
      </FilterBar>
      <Card pad={false}>
        {pg.rows.length ? (
          <table className="tbl">
            <thead><tr><th>Thời gian</th><th>Người dùng</th><th>Loại</th><th>Nội dung</th><th className="text-right">Điểm</th></tr></thead>
            <tbody>{pg.rows.map((t) => (
              <tr key={t.id}><td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(t.at)}</td><td><Link className="link" href={`/nguoi-dung/${t.userId}`}>{db.users[t.userId]?.name ?? '—'}</Link></td><td><Badge>{TX_LABEL[t.kind] ?? t.kind}</Badge></td><td className="max-w-[420px]">{t.note}</td><td className={`text-right font-bold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{t.amount > 0 ? '+' : ''}{t.amount}</td></tr>
            ))}</tbody>
          </table>
        ) : <Empty>Không có giao dịch nào.</Empty>}
        <Pager {...pg} base="/giao-dich" params={{ q: sp.q, kind: sp.kind, dir: sp.dir }} />
      </Card>
    </>
  );
}
