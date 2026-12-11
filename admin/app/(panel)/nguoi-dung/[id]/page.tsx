import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readDB } from '@/lib/db';
import { deviceGroups, userFlags, TX_LABEL, SURVEY_LABEL } from '@/lib/stats';
import { isLocked, isPremium, tier, ownerStats, RULES } from '@/lib/shared/rules';
import { PageTitle, Card, Badge, Avatar, KV, Tabs, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { userAction } from '@/app/actions';
import { num, dt, vnd, ago } from '@/lib/format';
import { RespBadge, PayBadge } from '@/components/StatusBadges';

const YEAR: Record<string, string> = { '1': 'Năm 1', '2': 'Năm 2', '3': 'Năm 3', '4': 'Năm 4', '5': 'Năm 5+', 'sau-dh': 'Sau đại học' };
const GENDER: Record<string, string> = { nam: 'Nam', nu: 'Nữ', khac: 'Khác' };
const REGION: Record<string, string> = { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam' };

export default async function UserDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const tab = (await searchParams).tab ?? 'tx';
  const db = await readDB();
  const u = db.users[id];
  if (!u || u.deletedAt) notFound();
  const dm = deviceGroups(db);
  const flags = userFlags(db, u, dm);
  const twins = Object.values(db.users).filter((x) => x.id !== u.id && !x.deletedAt && x.deviceIds.some((d) => d !== 'unknown' && u.deviceIds.includes(d)));
  const txs = db.txs.filter((t) => t.userId === u.id).sort((a, b) => b.at - a.at);
  const resp = Object.values(db.responses).filter((r) => r.userId === u.id).sort((a, b) => b.startedAt - a.startedAt);
  const surveys = Object.values(db.surveys).filter((s) => s.ownerId === u.id).sort((a, b) => b.createdAt - a.createdAt);
  const purchases = Object.values(db.purchases).filter((p) => p.userId === u.id).sort((a, b) => b.at - a.at);
  const notifs = db.notifs.filter((n) => n.userId === u.id).sort((a, b) => b.at - a.at);
  const spent = purchases.filter((p) => p.status === 'approved').reduce((a, p) => a + p.price, 0);
  const os = ownerStats(db, u.id);
  const t = tier(u.reputation);
  const activeStrikes = u.strikes.filter((s) => !s.revoked && Date.now() - s.at < RULES.strikeWindowMs).length;
  const referrer = u.referredBy ? db.users[u.referredBy] : undefined;
  const invited = Object.values(db.users).filter((x) => x.referredBy === u.id);

  return (
    <>
      <div className="mb-2 text-[12px]"><Link href="/nguoi-dung" className="link">← Người dùng</Link></div>
      <PageTitle
        title={<span className="flex items-center gap-3"><Avatar name={u.name} hue={u.avatarHue} size={40} />{u.name}</span>}
        sub={<span className="flex flex-wrap items-center gap-1.5">{u.email} {u.role === 'admin' && <Badge tone="ink">Admin</Badge>} {isPremium(u) && <Badge tone="brand">Premium tới {dt(u.premiumUntil)}</Badge>} {u.emailVerified ? <Badge tone="good">Đã xác nhận email</Badge> : <Badge>Chưa xác nhận email</Badge>} {flags.map((f) => <Badge key={f} tone={f === 'Đình chỉ' ? 'bad' : 'warn'}>{f}</Badge>)}</span>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Mini k="Số dư điểm" v={num(u.points)} />
        <Mini k="Uy tín" v={`${t.emoji} ${u.reputation}`} sub={t.name} />
        <Mini k="Phiếu hợp lệ / bị loại" v={`${u.approvedCount} / ${u.rejectedCount}`} />
        <Mini k="Cảnh cáo (30 ngày)" v={`${activeStrikes} / ${RULES.strikesToLock}`} sub={isLocked(u) ? `Khoá tới ${dt(u.lockedUntil)}` : undefined} />
        <Mini k="Đã chi" v={vnd(spent)} sub={`${purchases.filter((p) => p.status === 'approved').length} đơn`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <div className="space-y-5">
          <Card title="Hồ sơ">
            <KV rows={[
              ['Mã', <code key="i" className="text-[12px]">{u.id}</code>],
              ['Trường', u.school], ['Ngành', u.major], ['Năm học', YEAR[u.year] ?? u.year],
              ['Giới tính', GENDER[u.gender]], ['Khu vực', REGION[u.region]], ['Năm sinh', u.birthYear],
              ['Đăng ký', dt(u.createdAt)], ['Đồng ý chính sách', u.consentAt ? `${dt(u.consentAt)} (bản ${u.consentVersion})` : '—'],
              ['Mã mời', u.refCode ?? '—'],
              ['Được mời bởi', referrer ? <Link key="r" className="link" href={`/nguoi-dung/${referrer.id}`}>{referrer.name}</Link> : '—'],
              ['Đã mời', `${invited.length} người`],
              ['Chủ form', surveys.length ? `${surveys.length} khảo sát · duyệt ${Math.round(os.approveRate * 100)}% phiếu` : '—'],
              ['Chung thiết bị', twins.length ? <span key="t" className="flex flex-col">{twins.map((x) => <Link key={x.id} className="link" href={`/nguoi-dung/${x.id}`}>{x.name} ({x.email})</Link>)}</span> : 'Không'],
              ...(u.banned ? [['Lý do đình chỉ', <span key="b" className="text-rose-700">{u.banReason}</span>] as [string, React.ReactNode]] : []),
            ]} />
          </Card>

          <Card title="Điểm & Premium">
            <ActionForm action={userAction} resetOnOk className="space-y-2">
              <input type="hidden" name="id" value={u.id} />
              <div className="grid grid-cols-[130px_1fr] gap-2">
                <input name="value" placeholder="+50 / -20" className="input" />
                <input name="note" placeholder="Lý do (người dùng sẽ thấy)" className="input" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Submit value="points" className="btn-primary">Cộng / trừ điểm</Submit>
                <Submit value="premium">Thêm ngày Premium</Submit>
                {isPremium(u) && <Submit value="endPremium" confirm="Huỷ Premium của người này ngay?">Huỷ Premium</Submit>}
              </div>
              <p className="text-[11px] text-ink-mute">Ô số dùng cho cả điểm (có thể âm) và số ngày Premium.</p>
            </ActionForm>
          </Card>

          <Card title="Kiểm soát tài khoản">
            <ActionForm action={userAction} className="space-y-2">
              <input type="hidden" name="id" value={u.id} />
              <div className="grid grid-cols-[130px_1fr] gap-2">
                <input name="value" placeholder="Số ngày / điểm UT" className="input" />
                <input name="note" placeholder="Lý do" className="input" />
              </div>
              <div className="flex flex-wrap gap-2">
                {isLocked(u) ? <Submit value="unlock">Mở khoá</Submit> : <Submit value="lock">Khoá nhận điểm</Submit>}
                <Submit value="rep">Đặt uy tín</Submit>
                {!u.emailVerified && <Submit value="verify">Xác nhận email</Submit>}
                {u.banned
                  ? <Submit value="unban" className="btn-good">Gỡ đình chỉ</Submit>
                  : <Submit value="ban" className="btn-bad" confirm={`Đình chỉ ${u.name}? Các khảo sát đang chạy của họ sẽ bị tạm dừng.`}>Đình chỉ</Submit>}
                <Submit value="role" confirm={u.role === 'admin' ? `Thu hồi quyền admin của ${u.name}?` : `Cấp quyền admin cho ${u.name}? Người này sẽ vào được trang quản trị.`}>{u.role === 'admin' ? 'Thu hồi admin' : 'Cấp quyền admin'}</Submit>
              </div>
            </ActionForm>
          </Card>

          <Card title="Sửa hồ sơ">
            <ActionForm action={userAction} className="space-y-2">
              <input type="hidden" name="id" value={u.id} />
              <input name="name" defaultValue={u.name} className="input" placeholder="Tên" />
              <input name="school" defaultValue={u.school} className="input" placeholder="Trường" />
              <input name="major" defaultValue={u.major} className="input" placeholder="Ngành" />
              <Submit value="profile">Lưu hồ sơ</Submit>
            </ActionForm>
          </Card>

          <Card title="Nhắn riêng cho người này">
            <ActionForm action={userAction} resetOnOk className="space-y-2">
              <input type="hidden" name="id" value={u.id} />
              <textarea name="note" rows={2} className="input" placeholder="Nội dung hiện trong chuông thông báo của họ" />
              <Submit value="message">Gửi thông báo</Submit>
            </ActionForm>
          </Card>
        </div>

        <div>
          <Tabs base={`/nguoi-dung/${u.id}`} active={tab} items={[
            { key: 'tx', label: 'Giao dịch điểm', count: txs.length },
            { key: 'resp', label: 'Phiếu đã điền', count: resp.length },
            { key: 'surveys', label: 'Khảo sát', count: surveys.length },
            { key: 'buy', label: 'Đơn mua', count: purchases.length },
            { key: 'strikes', label: 'Cảnh cáo', count: u.strikes.length },
            { key: 'notifs', label: 'Thông báo', count: notifs.length },
          ]} />
          <Card pad={false}>
            {tab === 'tx' && (txs.length ? (
              <table className="tbl"><thead><tr><th>Thời gian</th><th>Loại</th><th>Nội dung</th><th className="text-right">Điểm</th></tr></thead>
                <tbody>{txs.slice(0, 200).map((t) => (
                  <tr key={t.id}><td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(t.at)}</td><td><Badge>{TX_LABEL[t.kind] ?? t.kind}</Badge></td><td>{t.note}</td><td className={`text-right font-bold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{t.amount > 0 ? '+' : ''}{t.amount}</td></tr>
                ))}</tbody></table>
            ) : <Empty>Chưa có giao dịch.</Empty>)}

            {tab === 'resp' && (resp.length ? (
              <table className="tbl"><thead><tr><th>Mã</th><th>Khảo sát</th><th>Trạng thái</th><th className="text-right">Thời gian làm</th><th className="text-right">Thưởng</th><th>Bắt đầu</th></tr></thead>
                <tbody>{resp.slice(0, 200).map((r) => (
                  <tr key={r.id}><td><code className="text-[12px]">{r.token}</code></td><td><Link className="link" href={`/khao-sat/${r.surveyId}`}>{db.surveys[r.surveyId]?.title ?? '—'}</Link>{(r.rejectReason || r.autoReason) && <div className="text-[12px] text-rose-600">{r.rejectReason || r.autoReason}</div>}</td><td><RespBadge s={r.status} />{r.dispute && <Badge tone="peach">KN: {r.dispute.status}</Badge>}</td><td className="text-right">{r.seconds ? `${Math.round(r.seconds / 60)} phút` : '—'}</td><td className="text-right">{r.reward}</td><td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(r.startedAt)}</td></tr>
                ))}</tbody></table>
            ) : <Empty>Chưa điền phiếu nào.</Empty>)}

            {tab === 'surveys' && (surveys.length ? (
              <table className="tbl"><thead><tr><th>Khảo sát</th><th>Trạng thái</th><th className="text-right">Thưởng</th><th className="text-right">Mục tiêu</th><th>Tạo lúc</th></tr></thead>
                <tbody>{surveys.map((s) => (
                  <tr key={s.id}><td><Link className="link" href={`/khao-sat/${s.id}`}>{s.title}</Link></td><td><Badge tone={s.status === 'active' ? 'good' : s.status === 'hidden' ? 'bad' : 'mute'}>{SURVEY_LABEL[s.status]}</Badge></td><td className="text-right">{s.reward}</td><td className="text-right">{s.target}</td><td className="text-[12px] text-ink-mute">{dt(s.createdAt)}</td></tr>
                ))}</tbody></table>
            ) : <Empty>Chưa đăng khảo sát nào.</Empty>)}

            {tab === 'buy' && (purchases.length ? (
              <table className="tbl"><thead><tr><th>Mã CK</th><th>Gói</th><th className="text-right">Số tiền</th><th>Trạng thái</th><th>Tạo lúc</th><th>Xử lý</th></tr></thead>
                <tbody>{purchases.map((p) => (
                  <tr key={p.id}><td><code className="text-[12px]">{p.ref}</code></td><td>{p.pack}</td><td className="text-right font-semibold">{vnd(p.price)}</td><td><PayBadge s={p.status} /></td><td className="text-[12px] text-ink-mute">{dt(p.at)}</td><td className="text-[12px] text-ink-mute">{p.decidedAt ? `${dt(p.decidedAt)}${p.note ? ' · ' + p.note : ''}` : '—'}</td></tr>
                ))}</tbody></table>
            ) : <Empty>Chưa mua gói nào.</Empty>)}

            {tab === 'strikes' && (u.strikes.length ? (
              <table className="tbl"><thead><tr><th>Thời gian</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
                <tbody>{u.strikes.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => (
                  <tr key={i}><td className="whitespace-nowrap text-[12px] text-ink-mute">{dt(s.at)}</td><td>{s.reason}</td>
                    <td>{s.revoked ? <Badge tone="good">Đã gỡ</Badge> : Date.now() - s.at < RULES.strikeWindowMs ? <Badge tone="warn">Còn hiệu lực</Badge> : <Badge>Hết hạn</Badge>}</td>
                    <td className="text-right">{!s.revoked && (
                      <ActionForm action={userAction}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="value" value={i} /><Submit value="revokeStrike">Gỡ cảnh cáo</Submit></ActionForm>
                    )}</td></tr>
                ))}</tbody></table>
            ) : <Empty>Không có cảnh cáo nào. 👏</Empty>)}

            {tab === 'notifs' && (notifs.length ? (
              <ul className="divide-y divide-ink/[.06]">{notifs.slice(0, 100).map((n) => (
                <li key={n.id} className="flex gap-3 px-4 py-2.5 text-[13px]"><span className="flex-1">{n.text}</span><span className="whitespace-nowrap text-[12px] text-ink-mute">{n.read ? '' : '● '}{ago(n.at)}</span></li>
              ))}</ul>
            ) : <Empty>Chưa có thông báo.</Empty>)}
          </Card>
        </div>
      </div>
    </>
  );
}

function Mini({ k, v, sub }: { k: string; v: React.ReactNode; sub?: string }) {
  return <div className="card p-3"><div className="text-[11px] font-semibold text-ink-mute">{k}</div><div className="mt-0.5 text-[18px] font-bold">{v}</div>{sub && <div className="text-[11px] text-ink-mute">{sub}</div>}</div>;
}
