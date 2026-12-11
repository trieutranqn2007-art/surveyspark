import Link from 'next/link';
import { readDB } from '@/lib/db';
import { finance, TX_LABEL } from '@/lib/stats';
import { PACKS } from '@/lib/shared/rules';
import { PageTitle, Card, Stat, Empty } from '@/components/ui';
import { BarChart, Bars } from '@/components/Charts';
import { vnd, num, pct, day } from '@/lib/format';

export default async function FinancePage() {
  const db = await readDB();
  const f = finance(db);
  const mLabels = f.months.map((m) => m.label);
  const p = f.points;
  const issued = p.kinds.filter((k) => ['welcome', 'earn', 'purchase', 'admin', 'dispute'].includes(k.kind)).reduce((a, k) => a + k.in, 0);

  return (
    <>
      <PageTitle title="Báo cáo tài chính" sub="Doanh thu tính theo ngày admin duyệt thanh toán. Số tiền là tiền chuyển khoản thật vào tài khoản ngân hàng." right={<a className="btn" href="/api/export?type=purchases">⬇ Xuất đơn hàng CSV</a>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tổng doanh thu" value={vnd(f.revenue)} sub={`${num(f.orders)} đơn đã duyệt`} />
        <Stat label="Giá trị đơn trung bình" value={vnd(Math.round(f.aov))} sub={`Mỗi người mua chi ${vnd(Math.round(f.arppu))}`} />
        <Stat label="Người trả tiền" value={num(f.payingUsers)} sub={`Tỉ lệ chuyển đổi ${pct(f.conversion, 1)} · ${f.repeatBuyers} mua lại`} />
        <Stat label="Đang chờ duyệt" value={vnd(f.pendingValue)} sub={`${f.pendingCount} đơn · tỉ lệ duyệt ${pct(f.approvalRate)}`} href="/thanh-toan" tone={f.pendingCount ? 'bad' : 'mute'} />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Doanh thu 12 tháng"><BarChart values={f.revenueByMonth} labels={mLabels} color="#FFA982" format={vnd} every={1} /></Card>
        <Card title="Doanh thu 30 ngày"><BarChart values={f.revenueByDay} labels={f.days.map((d) => d.label)} color="#8F7CFF" format={vnd} /></Card>
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card title="Doanh thu theo gói">
          {f.byPack.length ? <Bars rows={f.byPack.map((b) => ({ label: b.pack, value: b.revenue, sub: `${b.count} đơn` }))} format={vnd} color="#FFA982" /> : <Empty>Chưa có đơn nào.</Empty>}
          <div className="mt-4 border-t border-ink/[.07] pt-3 text-[12px] text-ink-mute">
            Bảng giá hiện tại: {Object.values(PACKS).map((k) => `${k.name} ${vnd(k.price)}`).join(' · ')}
          </div>
        </Card>
        <Card title="Bảng theo tháng" className="lg:col-span-2" pad={false}>
          <table className="tbl">
            <thead><tr><th>Tháng</th><th className="text-right">Số đơn</th><th className="text-right">Doanh thu</th><th className="text-right">Đơn trung bình</th></tr></thead>
            <tbody>{f.months.map((m, i) => ({ m, i })).reverse().filter(({ i }) => f.ordersByMonth[i] || i >= f.months.length - 3).map(({ m, i }) => (
              <tr key={m.key}><td className="font-semibold">{m.label}</td><td className="text-right">{f.ordersByMonth[i]}</td><td className="text-right font-semibold">{vnd(f.revenueByMonth[i])}</td><td className="text-right">{f.ordersByMonth[i] ? vnd(Math.round(f.revenueByMonth[i] / f.ordersByMonth[i])) : '—'}</td></tr>
            ))}</tbody>
          </table>
        </Card>
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Khách hàng chi nhiều nhất" pad={false}>
          {f.topBuyers.length ? (
            <table className="tbl"><thead><tr><th>Người mua</th><th className="text-right">Số đơn</th><th className="text-right">Đã chi</th><th>Lần cuối</th></tr></thead>
              <tbody>{f.topBuyers.map((b) => (
                <tr key={b.id}><td><Link className="link" href={`/nguoi-dung/${b.id}`}>{b.name}</Link><div className="text-[12px] text-ink-mute">{b.email}</div></td><td className="text-right">{b.count}</td><td className="text-right font-semibold">{vnd(b.revenue)}</td><td className="text-[12px] text-ink-mute">{day(b.last)}</td></tr>
              ))}</tbody></table>
          ) : <Empty>Chưa có người mua.</Empty>}
        </Card>

        <Card title="Kinh tế điểm">
          <div className="mb-4 grid grid-cols-2 gap-3 text-[13px]">
            <Box k="Điểm đang lưu hành" v={num(p.circulating)} sub={`≈ ${vnd(Math.round(p.liability))} theo giá bán lẻ`} />
            <Box k="Điểm đang giữ (phiếu chưa xong)" v={num(p.escrowOpen)} />
            <Box k="Phí sàn đã thu" v={`${num(p.fees)} điểm`} sub="20% mỗi phiếu hợp lệ, điểm này bị huỷ khỏi hệ thống" />
            <Box k="Điểm đã bán" v={num(p.sold)} sub={`trên tổng ${num(issued)} điểm đã phát ra`} />
          </div>
          <table className="tbl">
            <thead><tr><th>Nguồn</th><th className="text-right">Cộng vào</th><th className="text-right">Trừ ra</th></tr></thead>
            <tbody>{p.kinds.sort((a, b) => b.in + b.out - a.in - a.out).map((k) => (
              <tr key={k.kind}><td>{TX_LABEL[k.kind] ?? k.kind}</td><td className="text-right text-emerald-600">{k.in ? '+' + num(k.in) : ''}</td><td className="text-right text-rose-600">{k.out ? '−' + num(k.out) : ''}</td></tr>
            ))}</tbody>
          </table>
          <p className="mt-2 text-[12px] text-ink-mute">Nếu điểm phát ra (thưởng, điền phiếu) tăng nhanh hơn điểm bị đốt (phí sàn, đẩy tin), nhu cầu mua gói sẽ giảm. Theo dõi tỉ lệ này mỗi tháng.</p>
        </Card>
      </div>
    </>
  );
}

function Box({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return <div className="rounded-xl bg-[#FAF9FE] p-3"><div className="text-[11px] font-semibold text-ink-mute">{k}</div><div className="text-[17px] font-bold">{v}</div>{sub && <div className="text-[11px] text-ink-mute">{sub}</div>}</div>;
}
