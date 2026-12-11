import Link from 'next/link';
import { readDB } from '@/lib/db';
import { deviceGroups, userFlags } from '@/lib/stats';
import { ownerStats } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, Tabs, Empty, Avatar } from '@/components/ui';
import { SurveyBadge } from '@/components/StatusBadges';
import { ActionForm, Submit } from '@/components/ActionForm';
import { surveyAction } from '@/app/actions';
import { ago } from '@/lib/format';

export default async function ModerationPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab ?? 'surveys';
  const db = await readDB();
  const dm = deviceGroups(db);
  const reported = Object.values(db.surveys).filter((s) => s.status === 'hidden' || (s.reports.length > 0 && s.status !== 'closed')).sort((a, b) => b.reports.length - a.reports.length);
  const risky = Object.values(db.users).filter((u) => !u.deletedAt && !u.banned).map((u) => ({ u, flags: userFlags(db, u, dm).filter((f) => f !== 'Đang khoá') })).filter((x) => x.flags.length).sort((a, b) => b.flags.length - a.flags.length);
  const clusters = [...dm.entries()].filter(([, ids]) => ids.length > 1);

  return (
    <>
      <PageTitle title="Kiểm duyệt & rủi ro" sub="Khảo sát bị báo cáo (3 báo cáo sẽ tự ẩn), tài khoản có dấu hiệu gian lận và các nhóm tài khoản dùng chung thiết bị." />
      <Tabs base="/kiem-duyet" active={tab} items={[
        { key: 'surveys', label: 'Khảo sát bị báo cáo', count: reported.length },
        { key: 'risky', label: 'Tài khoản rủi ro', count: risky.length },
        { key: 'devices', label: 'Chung thiết bị', count: clusters.length },
      ]} />

      {tab === 'surveys' && (reported.length ? (
        <div className="space-y-3">{reported.map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/khao-sat/${s.id}`} className="font-bold hover:underline">{s.title}</Link><SurveyBadge s={s.status} /><Badge tone="bad">{s.reports.length} báo cáo</Badge>
              <span className="text-[12px] text-ink-mute">· chủ form <Link className="link" href={`/nguoi-dung/${s.ownerId}`}>{db.users[s.ownerId]?.name ?? '—'}</Link></span>
              <a className="link ml-auto text-[12px]" href={s.url} target="_blank" rel="noreferrer">Xem form gốc ↗</a>
            </div>
            <ul className="mt-2 space-y-1 text-[13px]">{s.reports.map((r, i) => <li key={i} className="rounded-lg bg-rose-50/60 px-3 py-1.5">“{r.reason}” <span className="text-[12px] text-ink-mute">· {db.users[r.userId]?.name ?? '—'}, {ago(r.at)}</span></li>)}</ul>
            <ActionForm action={surveyAction} className="mt-3">
              <input type="hidden" name="id" value={s.id} />
              <div className="flex flex-wrap gap-2">
                <Submit value="activate" className="btn-good">Không vi phạm · Cho chạy lại</Submit>
                <Submit value="clearReports">Chỉ xoá báo cáo</Submit>
                {s.status !== 'hidden' && <Submit value="hide">Ẩn để xem xét</Submit>}
                <Submit value="close" className="btn-bad" confirm="Gỡ khảo sát này vì vi phạm?">Vi phạm · Gỡ khảo sát</Submit>
              </div>
            </ActionForm>
          </div>
        ))}</div>
      ) : <Card><Empty>Không có khảo sát nào bị báo cáo.</Empty></Card>)}

      {tab === 'risky' && (
        <Card pad={false}>
          {risky.length ? (
            <table className="tbl">
              <thead><tr><th>Người dùng</th><th>Dấu hiệu</th><th className="text-right">Uy tín</th><th className="text-right">Hợp lệ / loại</th><th>Chủ form</th><th></th></tr></thead>
              <tbody>{risky.map(({ u, flags }) => {
                const os = ownerStats(db, u.id);
                return (
                  <tr key={u.id}>
                    <td><Link href={`/nguoi-dung/${u.id}`} className="flex items-center gap-2"><Avatar name={u.name} hue={u.avatarHue} /><span><b className="hover:underline">{u.name}</b><br /><span className="text-[12px] text-ink-mute">{u.email}</span></span></Link></td>
                    <td><div className="flex flex-wrap gap-1">{flags.map((f) => <Badge key={f} tone="warn">{f}</Badge>)}</div></td>
                    <td className="text-right">{u.reputation}</td>
                    <td className="text-right">{u.approvedCount} / {u.rejectedCount}</td>
                    <td className="text-[12px]">{os.reviewed ? `duyệt ${Math.round(os.approveRate * 100)}% (${os.reviewed})` : '—'}</td>
                    <td><Link className="btn" href={`/nguoi-dung/${u.id}`}>Xử lý →</Link></td>
                  </tr>
                );
              })}</tbody>
            </table>
          ) : <Empty>Không có tài khoản nào đáng ngờ.</Empty>}
        </Card>
      )}

      {tab === 'devices' && (clusters.length ? (
        <div className="grid gap-3 md:grid-cols-2">{clusters.map(([dev, ids]) => (
          <div key={dev} className="card p-4">
            <div className="mb-2 text-[12px] text-ink-mute">Thiết bị <code>{dev.slice(0, 8)}…</code> · {ids.length} tài khoản</div>
            <ul className="space-y-1.5">{ids.map((id) => { const u = db.users[id]; return (
              <li key={id} className="flex items-center gap-2 text-[13px]"><Avatar name={u.name} hue={u.avatarHue} size={22} /><Link className="link" href={`/nguoi-dung/${id}`}>{u.name}</Link><span className="text-[12px] text-ink-mute">{u.email} · {u.points} điểm</span>{u.banned && <Badge tone="bad">Đình chỉ</Badge>}</li>
            ); })}</ul>
          </div>
        ))}</div>
      ) : <Card><Empty>Không phát hiện tài khoản nào dùng chung thiết bị.</Empty></Card>)}
    </>
  );
}
