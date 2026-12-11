import Link from 'next/link';
import { CreditCard, Scale, ShieldAlert, Clock, UserX, Users, ClipboardList, FileCheck2, Wallet } from 'lucide-react';
import { readDB } from '@/lib/db';
import { overview, series, todo } from '@/lib/stats';
import { Card, PageTitle, Stat, Badge, Avatar } from '@/components/ui';
import { BarChart, LineChart } from '@/components/Charts';
import { vnd, num, ago, pct } from '@/lib/format';

export default async function Dashboard() {
  const db = await readDB();
  const o = overview(db);
  const s = series(db, 30);
  const t = todo(db);
  const labels = s.keys.map((k) => k.label);
  const growth = o.revenuePrevMonth ? (o.revenueMonth - o.revenuePrevMonth) / o.revenuePrevMonth : 0;

  const tasks = [
    { n: t.claimed.length, label: 'thanh toán chờ duyệt', href: '/thanh-toan', icon: CreditCard, tone: 'peach' },
    { n: t.disputes.length, label: 'khiếu nại chờ xử lý', href: '/khieu-nai', icon: Scale, tone: 'peach' },
    { n: t.reported.length, label: 'khảo sát bị báo cáo / ẩn', href: '/kiem-duyet', icon: ShieldAlert, tone: 'brand' },
    { n: t.stalePending.length, label: 'phiếu chờ chủ form duyệt > 48h', href: '/phieu?tab=pending', icon: Clock, tone: 'brand' },
    { n: t.risky.length, label: 'tài khoản có dấu hiệu rủi ro', href: '/kiem-duyet?tab=risky', icon: UserX, tone: 'brand' },
  ];

  const recent = [
    ...Object.values(db.users).filter((u) => !u.deletedAt).map((u) => ({ at: u.createdAt, text: <><b>{u.name}</b> đăng ký tài khoản</>, href: `/nguoi-dung/${u.id}`, who: u })),
    ...Object.values(db.surveys).map((x) => ({ at: x.createdAt, text: <><b>{db.users[x.ownerId]?.name ?? '—'}</b> đăng khảo sát “{x.title}”</>, href: `/khao-sat/${x.id}`, who: db.users[x.ownerId] })),
    ...Object.values(db.purchases).filter((p) => p.claimedAt).map((p) => ({ at: p.claimedAt!, text: <><b>{db.users[p.userId]?.name ?? '—'}</b> báo chuyển {vnd(p.price)} cho {p.pack}</>, href: '/thanh-toan?tab=all', who: db.users[p.userId] })),
  ].sort((a, b) => b.at - a.at).slice(0, 8);

  return (
    <>
      <PageTitle title="Dashboard" sub={`Cập nhật ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · dữ liệu trực tiếp từ app người dùng`} />

      <Card className="mb-5" title={t.total ? `Cần xử lý ngay (${t.total})` : 'Việc cần làm'} pad={false}>
        <div className="grid divide-y divide-ink/[.06] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
          {tasks.map((k) => {
            const Icon = k.icon;
            return (
              <Link key={k.href} href={k.href} className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-brand-50/60">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.n ? (k.tone === 'peach' ? 'bg-peach-100 text-peach-600' : 'bg-brand-100 text-brand-700') : 'bg-ink/[.05] text-ink-mute'}`}><Icon size={17} /></span>
                <div>
                  <div className={`text-[20px] font-bold leading-none ${k.n ? '' : 'text-ink-mute'}`}>{k.n}</div>
                  <div className="mt-1 text-[12px] leading-tight text-ink-mute group-hover:text-ink">{k.label}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Doanh thu tháng này" value={vnd(o.revenueMonth)} icon={<Wallet size={16} />} href="/tai-chinh"
          sub={o.revenuePrevMonth ? `${growth >= 0 ? '▲' : '▼'} ${pct(Math.abs(growth))} so với tháng trước` : `Tổng từ trước tới nay ${vnd(o.revenueTotal)}`} tone={o.revenuePrevMonth ? (growth >= 0 ? 'good' : 'bad') : 'mute'} />
        <Stat label="Người dùng" value={num(o.users)} icon={<Users size={16} />} href="/nguoi-dung" sub={`+${o.newUsers7} trong 7 ngày · ${o.premium} Premium`} tone={o.newUsers7 ? 'good' : 'mute'} />
        <Stat label="Khảo sát đang chạy" value={num(o.activeSurveys)} icon={<ClipboardList size={16} />} href="/khao-sat?tab=active" sub={`${num(o.surveys)} khảo sát từ trước tới nay`} />
        <Stat label="Phiếu đã nộp" value={num(o.responses)} icon={<FileCheck2 size={16} />} href="/phieu" sub={`${o.responsesToday} hôm nay · ${o.pending} chờ duyệt`} />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Doanh thu 30 ngày" right={<Link href="/tai-chinh" className="link text-[12px]">Báo cáo chi tiết →</Link>}>
          <BarChart values={s.revenue} labels={labels} color="#FFA982" format={vnd} />
        </Card>
        <Card title="Hoạt động 30 ngày">
          <LineChart labels={labels} series={[
            { name: 'Phiếu nộp', values: s.responses, color: '#8F7CFF' },
            { name: 'Người đăng ký', values: s.signups, color: '#E98A60' },
            { name: 'Khảo sát mới', values: s.surveys, color: '#2B2758' },
          ]} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Sức khoẻ cộng đồng" className="lg:col-span-1">
          <div className="space-y-3 text-[13px]">
            <Row k="Đã xác nhận email" v={`${num(o.verified)} / ${num(o.users)}`} p={o.users ? o.verified / o.users : 0} />
            <Row k="Hoạt động 7 ngày qua" v={num(o.activeUsers7)} p={o.users ? o.activeUsers7 / o.users : 0} />
            <Row k="Tỉ lệ phiếu hợp lệ" v={pct(o.responses ? o.approved / o.responses : 0)} p={o.responses ? o.approved / o.responses : 0} />
            <div className="flex gap-2 pt-1">
              <Badge tone={o.locked ? 'warn' : 'mute'}>{o.locked} đang khoá</Badge>
              <Badge tone={o.banned ? 'bad' : 'mute'}>{o.banned} đình chỉ</Badge>
            </div>
          </div>
        </Card>
        <Card title="Mới diễn ra" className="lg:col-span-2" pad={false}>
          <ul className="divide-y divide-ink/[.06]">
            {recent.map((r, i) => (
              <li key={i}>
                <Link href={r.href} className="flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50/50">
                  <Avatar name={r.who?.name ?? '?'} hue={r.who?.avatarHue} size={26} />
                  <span className="flex-1 text-[13px]">{r.text}</span>
                  <span className="whitespace-nowrap text-[12px] text-ink-mute">{ago(r.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v, p }: { k: string; v: string; p: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between"><span className="text-ink-mute">{k}</span><b>{v}</b></div>
      <div className="h-1.5 rounded-full bg-ink/[.06]"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.min(100, p * 100)}%` }} /></div>
    </div>
  );
}
