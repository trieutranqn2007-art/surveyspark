import Link from 'next/link';
import { readDB } from '@/lib/db';
import { ownerStats } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, Tabs, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { disputeAction } from '@/app/actions';
import { dt, ago } from '@/lib/format';

export default async function DisputesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab ?? 'open';
  const db = await readDB();
  const all = Object.values(db.responses).filter((r) => r.dispute).sort((a, b) => b.dispute!.at - a.dispute!.at);
  const open = all.filter((r) => r.dispute!.status === 'open').reverse();
  const done = all.filter((r) => r.dispute!.status !== 'open');
  const name = (id: string) => db.users[id]?.name ?? '—';

  return (
    <>
      <PageTitle title="Khiếu nại" sub="Người điền khiếu nại khi bị chủ form loại phiếu. Đảo quyết định: người điền được cộng điểm và gỡ cảnh cáo, chủ form bị thu lại điểm và trừ uy tín." />
      <Tabs base="/khieu-nai" active={tab} items={[{ key: 'open', label: 'Đang chờ', count: open.length }, { key: 'done', label: 'Đã xử lý', count: done.length }]} />
      {tab === 'open' ? (
        open.length ? (
          <div className="space-y-3">
            {open.map((r) => {
              const s = db.surveys[r.surveyId];
              const os = ownerStats(db, r.ownerId);
              const u = db.users[r.userId];
              return (
                <div key={r.id} className="card p-4">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-mute">
                    <code className="rounded bg-ink/[.06] px-1.5 py-0.5 font-bold text-ink">{r.token}</code>
                    <Link className="link" href={`/khao-sat/${r.surveyId}`}>{s?.title ?? '—'}</Link>
                    <span>· gửi {ago(r.dispute!.at)}</span>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-rose-50 p-3">
                      <div className="mb-1 text-[11px] font-bold uppercase text-rose-700">Chủ form loại vì</div>
                      <p className="text-[13px]">{r.rejectReason}</p>
                      <div className="mt-2 text-[12px] text-ink-mute"><Link className="link" href={`/nguoi-dung/${r.ownerId}`}>{name(r.ownerId)}</Link> · duyệt {Math.round(os.approveRate * 100)}% phiếu ({os.reviewed} đã xét){os.flagged && <> · <Badge tone="warn">Hay loại phiếu</Badge></>}</div>
                    </div>
                    <div className="rounded-xl bg-brand-50 p-3">
                      <div className="mb-1 text-[11px] font-bold uppercase text-brand-800">Người điền giải thích</div>
                      <p className="whitespace-pre-line text-[13px]">{r.dispute!.text}</p>
                      <div className="mt-2 text-[12px] text-ink-mute"><Link className="link" href={`/nguoi-dung/${r.userId}`}>{name(r.userId)}</Link> · uy tín {u?.reputation ?? '—'} · làm trong {r.seconds ? `${Math.round(r.seconds / 60)} phút` : '—'} (tối thiểu {s ? Math.round(s.minSeconds / 60) : '—'} phút) · {u?.approvedCount ?? 0} phiếu hợp lệ trước đó</div>
                    </div>
                  </div>
                  <ActionForm action={disputeAction} className="mt-3">
                    <input type="hidden" name="id" value={r.id} />
                    <div className="flex flex-wrap gap-2">
                      <input name="note" placeholder="Nhận xét của admin (cả hai bên sẽ thấy)" className="input min-w-[240px] flex-1" />
                      <Submit value="overturned" className="btn-good" confirm="Đảo quyết định: cộng điểm cho người điền, thu lại điểm và trừ uy tín chủ form?">Người điền đúng · Đảo quyết định</Submit>
                      <Submit value="upheld">Chủ form đúng · Giữ nguyên</Submit>
                    </div>
                  </ActionForm>
                </div>
              );
            })}
          </div>
        ) : <Card><Empty>Không có khiếu nại nào đang chờ.</Empty></Card>
      ) : (
        <Card pad={false}>
          {done.length ? (
            <table className="tbl">
              <thead><tr><th>Phiếu</th><th>Người điền</th><th>Chủ form</th><th>Kết quả</th><th>Nhận xét</th><th>Xử lý lúc</th></tr></thead>
              <tbody>{done.map((r) => (
                <tr key={r.id}><td><code className="text-[12px]">{r.token}</code></td><td>{name(r.userId)}</td><td>{name(r.ownerId)}</td>
                  <td>{r.dispute!.status === 'overturned' ? <Badge tone="good">Đảo quyết định</Badge> : <Badge>Giữ nguyên</Badge>}</td>
                  <td className="max-w-[320px] text-[12px]">{r.dispute!.adminNote}</td><td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(r.dispute!.resolvedAt)}</td></tr>
              ))}</tbody>
            </table>
          ) : <Empty>Chưa có khiếu nại nào được xử lý.</Empty>}
        </Card>
      )}
    </>
  );
}
