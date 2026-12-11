import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readDB } from '@/lib/db';
import { surveyCounts, ownerStats, costFor } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, KV, Empty } from '@/components/ui';
import { SurveyBadge } from '@/components/StatusBadges';
import { ActionForm, Submit } from '@/components/ActionForm';
import ResponseTable from '@/components/ResponseTable';
import { surveyAction } from '@/app/actions';
import { dt, ago, dayKey } from '@/lib/format';

const YEAR: Record<string, string> = { '1': 'Năm 1', '2': 'Năm 2', '3': 'Năm 3', '4': 'Năm 4', '5': 'Năm 5+', 'sau-dh': 'Sau ĐH' };

export default async function SurveyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await readDB();
  const s = db.surveys[id];
  if (!s) notFound();
  const o = db.users[s.ownerId];
  const c = surveyCounts(db, s.id);
  const os = ownerStats(db, s.ownerId);
  const resp = Object.values(db.responses).filter((r) => r.surveyId === s.id).sort((a, b) => b.startedAt - a.startedAt);
  const f = s.filters;
  const filt = [f.schools.join(', '), f.majors.join(', '), f.years.map((y) => YEAR[y] ?? y).join(', '), f.genders.join(', '), f.regions.join(', '), f.minReputation ? `uy tín ≥ ${f.minReputation}` : ''].filter(Boolean);
  const spent = resp.filter((r) => r.status === 'approved').reduce((a, r) => a + (r.cost ?? r.reward), 0);

  return (
    <>
      <div className="mb-2 text-[12px]"><Link href="/khao-sat" className="link">← Khảo sát</Link></div>
      <PageTitle title={s.title} sub={<span className="flex flex-wrap items-center gap-1.5"><SurveyBadge s={s.status} /><Badge>{s.field}</Badge>{s.hiddenReason && <span className="text-rose-600">· {s.hiddenReason}</span>}</span>}
        right={<a className="btn" href={s.url} target="_blank" rel="noreferrer">Mở form gốc ↗</a>} />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[['Hợp lệ', `${c.approved} / ${s.target}`], ['Chờ duyệt', c.pending], ['Đang làm', c.started], ['Bị loại', c.rejected + c.auto], ['Điểm chủ form đã trả', spent]].map(([k, v]) => (
          <div key={String(k)} className="card p-3"><div className="text-[11px] font-semibold text-ink-mute">{k}</div><div className="mt-0.5 text-[18px] font-bold">{v}</div></div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card title="Thông tin">
            <KV rows={[
              ['Chủ form', o ? <span key="o"><Link className="link" href={`/nguoi-dung/${o.id}`}>{o.name}</Link> · duyệt {Math.round(os.approveRate * 100)}% phiếu{os.flagged && <Badge tone="warn">Loại nhiều</Badge>}</span> : '—'],
              ['Mô tả', <span key="d" className="whitespace-pre-line">{s.description || '—'}</span>],
              ['Thưởng / phiếu', `${s.reward} điểm (chủ form trả ${costFor(s.reward)} gồm phí sàn)`],
              ['Thời gian', `ước tính ${s.estMinutes} phút · tối thiểu ${s.minSeconds} giây`],
              ['Đối tượng', filt.length ? filt.join(' · ') : 'Mọi người'],
              ['Câu sàng lọc', s.screen ? `${s.screen.question} → nhận: ${s.screen.accept.map((i) => s.screen!.options[i]).join(', ')}` : 'Không'],
              ['Câu kiểm tra', s.check ? `${s.check.question} → ${s.check.options[s.check.answer]}` : 'Không'],
              ['Đồng bộ Google Form', s.hookLastAt ? `Đang bật · tín hiệu cuối ${ago(s.hookLastAt)}${s.hookUnmatched ? ` · ${s.hookUnmatched} mã không khớp` : ''}` : 'Chưa bật'],
              ['Tạo lúc', dt(s.createdAt)], ['Hạn nhận phiếu', s.deadline ? dt(s.deadline) : 'Không đặt'],
              ['Đẩy tin', (s.boostedUntil ?? 0) > Date.now() ? `tới ${dt(s.boostedUntil)}` : 'Không'],
            ]} />
          </Card>

          {s.reports.length > 0 && (
            <Card title={`Báo cáo từ người dùng (${s.reports.length})`} pad={false}>
              <ul className="divide-y divide-ink/[.06]">{s.reports.map((r, i) => (
                <li key={i} className="flex gap-3 px-4 py-2.5 text-[13px]"><Link className="link" href={`/nguoi-dung/${r.userId}`}>{db.users[r.userId]?.name ?? '—'}</Link><span className="flex-1">{r.reason}</span><span className="text-[12px] text-ink-mute">{ago(r.at)}</span></li>
              ))}</ul>
            </Card>
          )}

          <Card title={`Phiếu điền (${resp.length})`} pad={false}>
            {resp.length ? <ResponseTable rows={resp.map((r) => ({ id: r.id, token: r.token, status: r.status, who: db.users[r.userId]?.name ?? '—', whoId: r.userId, survey: s.title, surveyId: s.id, seconds: r.seconds, reward: r.reward, at: r.submittedAt ?? r.startedAt, reason: r.rejectReason || r.autoReason, dispute: r.dispute?.status }))} hideSurvey /> : <Empty>Chưa có ai điền.</Empty>}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Trạng thái">
            <ActionForm action={surveyAction} className="space-y-2">
              <input type="hidden" name="id" value={s.id} />
              <input name="note" placeholder="Lý do (chủ form sẽ thấy)" className="input" />
              <div className="flex flex-wrap gap-2">
                {s.status !== 'active' && <Submit value="activate" className="btn-good">Cho chạy lại</Submit>}
                {s.status === 'active' && <Submit value="pause">Tạm dừng</Submit>}
                {s.status !== 'hidden' && <Submit value="hide" className="btn-bad">Ẩn để xem xét</Submit>}
                {s.status !== 'closed' && <Submit value="close" className="btn-bad" confirm="Đóng hẳn khảo sát này? Chủ form sẽ được thông báo.">Đóng hẳn</Submit>}
                {s.reports.length > 0 && <Submit value="clearReports">Xoá báo cáo</Submit>}
              </div>
            </ActionForm>
          </Card>
          <Card title="Đẩy lên đầu bảng tin">
            <ActionForm action={surveyAction} className="flex gap-2">
              <input type="hidden" name="id" value={s.id} />
              <input name="value" placeholder="Số ngày" defaultValue="1" className="input w-24" />
              <Submit value="boost">Đẩy miễn phí</Submit>
            </ActionForm>
          </Card>
          <Card title="Sửa thông tin">
            <ActionForm action={surveyAction} className="space-y-2">
              <input type="hidden" name="id" value={s.id} />
              <div><label className="label">Tiêu đề</label><input name="title" defaultValue={s.title} className="input" /></div>
              <div><label className="label">Mô tả</label><textarea name="description" defaultValue={s.description} rows={4} className="input" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="label">Số phiếu mục tiêu</label><input name="target" defaultValue={s.target} className="input" /></div>
                <div><label className="label">Hạn nhận phiếu</label><input type="date" name="deadline" defaultValue={s.deadline ? dayKey(s.deadline) : ''} className="input" /></div>
              </div>
              <Submit value="edit" className="btn-primary">Lưu thay đổi</Submit>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
