import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { PACKS, isPremium } from '@/lib/rules';
import { PageHeader } from '@/components/ui';
import Pricing from '@/components/Pricing';

export default async function UpgradePage() {
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const pending = user ? Object.values(db.purchases).find((p) => p.userId === user.id && p.status === 'pending') : undefined;
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHeader eyebrow="Khi deadline dí sát" title={<>Nâng cấp <span className="text-gradient">SurveySpark</span></>} sub="Đổi điểm luôn miễn phí. Gói trả phí chỉ dành cho lúc bạn cần nhanh hơn hoặc cần lọc đối tượng sâu hơn." />
      <Pricing packs={PACKS} loggedIn={!!user} premiumUntil={user && isPremium(user) ? user.premiumUntil! : null} pending={pending ? { pack: pending.pack, ref: pending.ref, price: pending.price } : null} />
    </div>
  );
}
