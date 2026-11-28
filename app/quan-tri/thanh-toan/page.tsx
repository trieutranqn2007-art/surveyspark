import Link from 'next/link';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { readPayToken } from '@/lib/mail';
import { BANK } from '@/lib/rules';
import PayDecision from '@/components/PayDecision';
import PayAdminList from '@/components/PayAdminList';
import { PageHeader } from '@/components/ui';
import { ShieldCheck } from 'lucide-react';

export const metadata = { title: 'Quản trị thanh toán – SurveySpark', robots: { index: false } };

export default async function PayAdminPage({ searchParams }: { searchParams: Promise<{ t?: string; d?: string }> }) {
  const { t, d } = await searchParams;
  const db = await readDB();

  // 1) Mở từ email: duyệt nhanh 1 giao dịch (link đã ký, không cần đăng nhập)
  if (t) {
    const id = await readPayToken(t);
    const p = id ? db.purchases[id] : undefined;
    const u = p ? db.users[p.userId] : undefined;
    return (
      <div className="mx-auto max-w-lg px-5 py-14">
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-brand-700"><ShieldCheck className="h-5 w-5" /> Quản trị thanh toán</div>
        {!p || !u ? (
          <div className="card text-center"><p className="text-lg font-bold">Liên kết không hợp lệ hoặc đã hết hạn</p><Link href="/quan-tri/thanh-toan" className="btn-soft mt-4">Mở trang quản trị</Link></div>
        ) : (
          <PayDecision
            token={t}
            initial={d === 'rejected' ? 'rejected' : 'approved'}
            p={{ ref: p.ref, pack: p.pack, price: p.price, status: p.status, points: p.points, premiumDays: p.premiumDays, claimedAt: p.claimedAt ?? null, at: p.at }}
            buyer={{ name: u.name, email: u.email }}
          />
        )}
      </div>
    );
  }

  // 2) Trang quản trị đầy đủ: cần tài khoản admin
  const me = await currentUser();
  if (!me || me.role !== 'admin')
    return (
      <div className="mx-auto max-w-md px-5 py-20">
        <div className="card text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-brand-600" />
          <h1 className="mt-3 text-xl font-extrabold">Chỉ dành cho quản trị viên</h1>
          <p className="mt-1 text-sm text-ink-soft">Đăng nhập tài khoản admin (hoặc nhận quyền ở trang /admin bằng mã quản trị) để xem thanh toán.</p>
          <Link href="/dang-nhap?next=/quan-tri/thanh-toan" className="btn-primary mt-5">Đăng nhập</Link>
        </div>
      </div>
    );
  const rows = Object.values(db.purchases)
    .sort((a, b) => (b.claimedAt ?? b.at) - (a.claimedAt ?? a.at))
    .map((p) => ({ ...p, buyer: db.users[p.userId]?.name ?? '—', email: db.users[p.userId]?.email ?? '' }));
  const revenue = rows.filter((r) => r.status === 'approved').reduce((a, r) => a + r.price, 0);
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHeader eyebrow="Quản trị" title={<>Thanh toán <span className="text-gradient">& kích hoạt gói</span></>} sub={`Đối chiếu với tài khoản ${BANK.bankName} ${BANK.account} (${BANK.holder}). Giao dịch “Đã báo chuyển” cần bạn kiểm tra app ngân hàng rồi bấm duyệt.`}>
        <div className="glass rounded-3xl px-5 py-3 text-sm"><p className="text-ink-mute">Doanh thu đã duyệt</p><p className="text-xl font-extrabold text-emerald-600">{revenue.toLocaleString('vi-VN')}đ</p></div>
      </PageHeader>
      <PayAdminList rows={rows} />
    </div>
  );
}
