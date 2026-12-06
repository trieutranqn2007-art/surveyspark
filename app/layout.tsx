import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import HelpBubble from '@/components/HelpBubble';
import SparkClicks from '@/components/SparkClicks';
import { currentUser } from '@/lib/auth';
import { readDB } from '@/lib/db';
import Link from 'next/link';
import { Brand } from '@/components/ui';

export const metadata: Metadata = {
  title: 'SurveySpark – Khảo sát dễ hơn, nghiên cứu chất hơn',
  description: 'Nền tảng trao đổi khảo sát dành cho sinh viên Việt Nam: điền form để nhận điểm, dùng điểm để có người trả lời, có chống gian lận và báo cáo chất lượng dữ liệu.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  let notifs: { id: string; text: string; href?: string; tone: string; at: number; read: boolean }[] = [];
  if (user && !user.banned) {
    const db = await readDB();
    notifs = db.notifs.filter((n) => n.userId === user.id).slice(-30).reverse();
  }
  const nav = user && !user.banned ? { name: user.name, avatarHue: user.avatarHue, points: user.points, role: user.role, reputation: user.reputation } : null;
  return (
    <html lang="vi">
      <body>
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-cream">
          <div className="absolute -right-40 -top-48 h-[560px] w-[560px] rounded-full bg-pink-100" />
          <div className="absolute -bottom-56 -left-48 h-[520px] w-[520px] rounded-full bg-brand-100/80" />
        </div>
        <Navbar user={nav} notifs={notifs} />
        {user?.banned && (
          <div className="mx-auto max-w-3xl px-5 pt-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Tài khoản của bạn đã bị đình chỉ: {user.banReason}. Liên hệ admin nếu bạn cho rằng đây là nhầm lẫn.</div>
          </div>
        )}
        <main className="min-h-[70vh]">{children}</main>
        <footer className="mt-24 border-t-2 border-ink bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-9 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Brand className="h-12" />
              <p className="max-w-xs text-sm text-ink-soft">Nền tảng trao đổi khảo sát dành cho sinh viên Việt Nam. Cho đi 5 phút, nhận lại cả trăm phiếu.</p>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink">
                <Link href="/khao-sat" className="hover:text-brand-600">Khảo sát</Link>
                <Link href="/bang-xep-hang" className="hover:text-brand-600">Bảng xếp hạng</Link>
                <Link href="/thong-ke" className="hover:text-brand-600">Thống kê</Link>
                <Link href="/quy-dinh" className="hover:text-brand-600">Quy định</Link>
                <Link href="/nang-cap" className="hover:text-brand-600">Nâng cấp</Link>
                <Link href="/gioi-thieu" className="hover:text-brand-600">Giới thiệu</Link>
                <Link href="/chinh-sach-bao-mat" className="hover:text-brand-600">Bảo mật</Link>
                <Link href="/dieu-khoan" className="hover:text-brand-600">Điều khoản</Link>
              </div>
              <p className="text-xs text-ink-mute">© 2026 SurveySpark · Dành cho sinh viên Việt Nam · Hỗ trợ: 0816 133 458</p>
            </div>
          </div>
        </footer>
        <HelpBubble />
        <SparkClicks />
      </body>
    </html>
  );
}
