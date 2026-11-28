import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { PACKS, isPremium, RULES, BANK } from '@/lib/rules';
import { vietQrDataUrl } from '@/lib/vietqr';
import { PageHeader } from '@/components/ui';
import Pricing from '@/components/Pricing';

export default async function UpgradePage() {
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const open = user ? Object.values(db.purchases).filter((p) => p.userId === user.id && (p.status === 'pending' || p.status === 'claimed')).sort((a, b) => b.at - a.at)[0] : undefined;
  const history = user ? Object.values(db.purchases).filter((p) => p.userId === user.id && p.status !== 'pending').sort((a, b) => b.at - a.at).slice(0, 5).map((p) => ({ id: p.id, pack: p.pack, ref: p.ref, price: p.price, status: p.status, at: p.at })) : [];
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHeader eyebrow="Khi deadline dí sát" title={<>Nâng cấp <span className="text-gradient">SurveySpark</span></>} sub="Đổi điểm luôn miễn phí. Gói trả phí chỉ dành cho lúc bạn cần nhanh hơn hoặc cần lọc đối tượng sâu hơn." />
      <Pricing
        packs={PACKS}
        loggedIn={!!user}
        points={user?.points ?? 0}
        premiumUntil={user && isPremium(user) ? user.premiumUntil! : null}
        open={open ? { id: open.id, ref: open.ref, pack: open.pack, price: open.price, status: open.status, qr: await vietQrDataUrl(BANK.napasBin, BANK.account, open.price, open.ref), bank: BANK } : null}
        history={history}
        redeem={RULES.premiumByPoints}
      />
    </div>
  );
}
