import Sidebar from '@/components/Sidebar';
import Toaster from '@/components/Toaster';
import { requireAdmin } from '@/lib/auth';
import { readDB } from '@/lib/db';
import { todo } from '@/lib/stats';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const db = await readDB();
  const t = todo(db);
  const counts = {
    payments: t.claimed.length,
    disputes: t.disputes.length,
    moderation: t.reported.length,
    pending: Object.values(db.responses).filter((r) => r.status === 'pending').length,
  };
  return (
    <div className="min-h-screen">
      <Sidebar counts={counts} me={{ name: me.name, email: me.email }} userAppUrl={process.env.USER_APP_URL || 'https://surveyspark-flax.vercel.app'} />
      <main className="lg:pl-[244px]">
        <div className="mx-auto max-w-[1280px] px-4 py-6 lg:px-8">{children}</div>
      </main>
      <Toaster />
    </div>
  );
}
