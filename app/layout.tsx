import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import HelpBubble from '@/components/HelpBubble';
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
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            background:
              'radial-gradient(520px 520px at 0% 0%, rgba(213,205,255,.75), transparent 70%),' +
              'radial-gradient(480px 480px at 100% 12%, rgba(241,120,214,.22), transparent 70%),' +
              'radial-gradient(620px 560px at 45% 100%, rgba(186,230,253,.6), transparent 70%), #f6f4ff',
          }}
        />
        <Navbar user={nav} notifs={notifs} />
        {user?.banned && (
          <div className="mx-auto max-w-3xl px-5 pt-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Tài khoản của bạn đã bị đình chỉ: {user.banReason}. Liên hệ admin nếu bạn cho rằng đây là nhầm lẫn.</div>
          </div>
        )}
        <main className="min-h-[70vh]">{children}</main>
        <footer className="mt-24 border-t border-brand-100/70 bg-white/60">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
            <div>
              <Brand />
              <p className="mt-2 max-w-md text-sm text-ink-mute">Nền tảng trao đổi khảo sát dành cho sinh viên Việt Nam. Cho đi 5 phút, nhận lại cả trăm phiếu.</p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
              <Link href="/khao-sat" className="hover:text-brand-600">Khảo sát</Link>
              <Link href="/bang-xep-hang" className="hover:text-brand-600">Bảng xếp hạng</Link>
              <Link href="/thong-ke" className="hover:text-brand-600">Thống kê</Link>
              <Link href="/quy-dinh" className="hover:text-brand-600">Quy định cộng đồng</Link>
              <Link href="/nang-cap" className="hover:text-brand-600">Nâng cấp</Link>
            </div>
          </div>
        </footer>
        <HelpBubble />
      </body>
    </html>
  );
}
