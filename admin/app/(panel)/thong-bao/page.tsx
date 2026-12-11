import { readDB } from '@/lib/db';
import { PageTitle, Card, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { broadcast } from '@/app/actions';
import { dt } from '@/lib/format';

export default async function BroadcastPage() {
  const db = await readDB();
  const now = Date.now();
  const live = Object.values(db.users).filter((u) => !u.deletedAt && !u.banned);
  const owners = new Set(Object.values(db.surveys).map((s) => s.ownerId));
  const seg = [
    ['all', 'Tất cả người dùng', live.length],
    ['premium', 'Đang dùng Premium', live.filter((u) => (u.premiumUntil ?? 0) > now).length],
    ['free', 'Chưa có Premium', live.filter((u) => !((u.premiumUntil ?? 0) > now)).length],
    ['owners', 'Người từng đăng khảo sát', live.filter((u) => owners.has(u.id)).length],
    ['new7', 'Đăng ký trong 7 ngày', live.filter((u) => now - u.createdAt < 7 * 86400000).length],
    ['unverified', 'Chưa xác nhận email', live.filter((u) => !u.emailVerified).length],
  ] as const;
  const history = (db.adminLog ?? []).filter((l) => l.action === 'Gửi thông báo hàng loạt').reverse().slice(0, 20);

  return (
    <>
      <PageTitle title="Gửi thông báo" sub="Thông báo hiện trong chuông 🔔 của app người dùng. Dùng cho khuyến mãi, bảo trì, nhắc xác nhận email…" />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card title="Soạn thông báo">
          <ActionForm action={broadcast} resetOnOk confirm="Gửi thông báo này tới cả nhóm đã chọn?" className="space-y-3">
            <div><label className="label">Gửi tới</label>
              <select name="segment" className="input">{seg.map(([k, l, c]) => <option key={k} value={k}>{l} ({c} người)</option>)}</select>
            </div>
            <div><label className="label">Nội dung (tối đa 280 ký tự)</label><textarea name="text" rows={3} maxLength={280} className="input" placeholder="Ví dụ: Cuối tuần này giảm 20% Gói Chạy Nước Rút!" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Màu</label><select name="tone" className="input"><option value="info">Thông tin</option><option value="good">Tin vui</option><option value="warn">Lưu ý</option></select></div>
              <div><label className="label">Bấm vào sẽ mở</label><select name="href" className="input"><option value="">Không mở trang nào</option><option value="/nang-cap">Trang mua gói</option><option value="/khao-sat">Bảng tin khảo sát</option><option value="/quan-ly/tao">Tạo khảo sát</option><option value="/ho-so">Hồ sơ</option><option value="/quy-dinh">Quy định</option></select></div>
            </div>
            <Submit className="btn-primary">Gửi thông báo</Submit>
          </ActionForm>
        </Card>
        <Card title="Đã gửi gần đây" pad={false}>
          {history.length ? <ul className="divide-y divide-ink/[.06]">{history.map((h) => (
            <li key={h.id} className="px-4 py-2.5 text-[13px]"><div>{h.detail}</div><div className="mt-0.5 text-[12px] text-ink-mute">{h.target} · {h.adminName} · {dt(h.at)}</div></li>
          ))}</ul> : <Empty>Chưa gửi thông báo nào.</Empty>}
        </Card>
      </div>
    </>
  );
}
