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
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden noise">
          <div className="absolute -left-40 -top-40 h-[520px] w-[520px] animate-blob rounded-full bg-brand-200/60 blur-3xl" />
          <div className="absolute -right-32 top-24 h-[460px] w-[460px] animate-blob rounded-full bg-pink-400/20 blur-3xl [animation-delay:-6s]" />
          <div className="absolute bottom-[-200px] left-1/3 h-[560px] w-[560px] animate-blob rounded-full bg-sky-200/50 blur-3xl [animation-delay:-12s]" />
        </div>
        <Navbar user={nav} notifs={notifs} />
        {user?.banned && (
          <div className="mx-auto max-w-3xl px-5 pt-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Tài khoản của bạn đã bị đình chỉ: {user.banReason}. Liên hệ admin nếu bạn cho rằng đây là nhầm lẫn.</div>
          </div>
        )}
        <main className="min-h-[70vh]">{children}</main>
        <footer className="mt-24 border-t border-brand-100/70 bg-white/40 backdrop-blur">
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
