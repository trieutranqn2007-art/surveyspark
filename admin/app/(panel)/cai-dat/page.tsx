import Link from 'next/link';
import { readDB } from '@/lib/db';
import { RULES, PACKS, BANK, POLICY_VERSION } from '@/lib/shared/rules';
import { PageTitle, Card, KV, Badge, Avatar, FilterBar, paginate, Pager, Empty } from '@/components/ui';
import { vnd, dt, ago } from '@/lib/format';

const H = 3600_000, D = 86400_000;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const db = await readDB();
  const admins = Object.values(db.users).filter((u) => u.role === 'admin' && !u.deletedAt);
  const q = (sp.q ?? '').toLowerCase().trim();
  let log = [...(db.adminLog ?? [])].reverse();
  if (q) log = log.filter((l) => [l.action, l.target, l.detail, l.adminName].join(' ').toLowerCase().includes(q));
  const pg = paginate(log, Number(sp.page));

  return (
    <>
      <PageTitle title="Cài đặt & nhật ký" sub="Quy tắc đang áp dụng trên app người dùng (sửa trong mã nguồn lib/rules.ts) và nhật ký mọi thao tác của admin." />
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card title="Quy tắc điểm">
          <KV rows={[
            ['Thưởng chào mừng', `${RULES.welcomePoints} điểm`], ['Phí sàn', `${RULES.platformFee * 100}% mỗi phiếu (tối thiểu 1 điểm)`],
            ['Giới hạn kiếm điểm/ngày', `${RULES.dailyEarnCap} điểm (Premium ${RULES.dailyEarnCapPremium})`], ['Số phiếu điền/ngày', `${RULES.dailyCap} (Premium ${RULES.dailyCapPremium})`],
            ['Thưởng mời bạn', `${RULES.referralReward} điểm`], ['Đổi điểm lấy Premium', `${RULES.premiumByPoints.cost} điểm = ${RULES.premiumByPoints.days} ngày`],
            ['Khảo sát chạy cùng lúc', `${RULES.maxActiveSurveys} (Premium ${RULES.maxActiveSurveysPremium})`],
          ]} />
        </Card>
        <Card title="Quy tắc chống gian lận">
          <KV rows={[
            ['Hạn duyệt của chủ form', `${RULES.reviewWindowMs / H} giờ, quá hạn tự duyệt`], ['Phiên làm form hết hạn', `${RULES.sessionTimeoutMs / H} giờ`],
            ['Khoá khi', `${RULES.strikesToLock} cảnh cáo trong ${RULES.strikeWindowMs / D} ngày → khoá ${RULES.lockMs / D} ngày`],
            ['Uy tín', `bắt đầu ${RULES.rep.start}, khoá ${RULES.lockMsLowRep / D} ngày nếu dưới ${RULES.rep.lockBelow}`],
            ['Phạt uy tín', `bị loại ${RULES.rep.reject}, hệ thống loại ${RULES.rep.autoReject}, quá giờ ${RULES.timeoutRepPenalty}`],
            ['Chuộc lỗi', `${RULES.redeemAfter} phiếu hợp lệ liên tiếp gỡ 1 cảnh cáo`], ['Thời hạn khiếu nại', `${RULES.disputeWindowMs / D} ngày`],
            ['Đình chỉ', `sau ${RULES.locksToBan} lần bị khoá`], ['Đăng ký / mạng / ngày', RULES.signupPerIpPerDay],
          ]} />
        </Card>
        <div className="space-y-5">
          <Card title="Gói bán & thanh toán">
            <KV rows={[
              ...Object.values(PACKS).map((p) => [p.name, `${vnd(p.price)} · ${p.points} điểm${p.premiumDays ? ` + ${p.premiumDays} ngày Premium` : ''}`] as [string, string]),
              ['Tài khoản nhận', `${BANK.bankName} ${BANK.account} · ${BANK.holder}`], ['Bản chính sách', POLICY_VERSION],
            ]} />
          </Card>
          <Card title={`Admin (${admins.length})`} pad={false}>
            <ul className="divide-y divide-ink/[.06]">{admins.map((a) => (
              <li key={a.id}><Link href={`/nguoi-dung/${a.id}`} className="flex items-center gap-2 px-4 py-2.5 text-[13px] hover:bg-brand-50/50"><Avatar name={a.name} hue={a.avatarHue} size={24} /><span className="flex-1"><b>{a.name}</b> <span className="text-ink-mute">{a.email}</span></span>{a.banned && <Badge tone="bad">Đình chỉ</Badge>}</Link></li>
            ))}</ul>
            <p className="border-t border-ink/[.07] px-4 py-2.5 text-[12px] text-ink-mute">Cấp hoặc thu hồi quyền admin trong trang chi tiết của từng người dùng.</p>
          </Card>
        </div>
      </div>

      <Card title="Nhật ký thao tác admin" pad={false}>
        <div className="px-4 pt-3"><FilterBar><input name="q" defaultValue={sp.q} placeholder="Tìm thao tác, người bị tác động, admin…" className="input max-w-sm" /><button className="btn btn-primary">Tìm</button></FilterBar></div>
        {pg.rows.length ? (
          <table className="tbl">
            <thead><tr><th>Thời gian</th><th>Admin</th><th>Thao tác</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead>
            <tbody>{pg.rows.map((l) => (
              <tr key={l.id}><td className="whitespace-nowrap text-[12px] text-ink-mute" title={dt(l.at)}>{ago(l.at)}</td><td>{l.adminName}</td><td><Badge tone="brand">{l.action}</Badge></td><td>{l.target}</td><td className="max-w-[360px] text-[12px] text-ink-soft">{l.detail}</td></tr>
            ))}</tbody>
          </table>
        ) : <Empty>Chưa có thao tác nào.</Empty>}
        <Pager {...pg} base="/cai-dat" params={{ q: sp.q }} />
      </Card>
    </>
  );
}
