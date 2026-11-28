import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { matches, surveyCounts, todayCount, isLocked, dailyCapFor } from '@/lib/rules';
import { PageHeader, Alert } from '@/components/ui';
import Feed from '@/components/Feed';
import Link from 'next/link';
import type { CardData } from '@/components/SurveyCard';

export default async function SurveysPage() {
  const [db, user] = await Promise.all([readDB(), currentUser()]);
  const mine = user ? new Set(Object.values(db.responses).filter((r) => r.userId === user.id && r.status !== 'expired').map((r) => [r.surveyId, r.status] as const).map(([id]) => id)) : new Set<string>();
  const statusOf = (sid: string) => (user ? Object.values(db.responses).find((r) => r.userId === user.id && r.surveyId === sid && r.status !== 'expired')?.status : undefined);
  const label: Record<string, string> = { started: 'Đang làm', pending: 'Chờ duyệt', approved: 'Đã nhận điểm', rejected: 'Bị loại', auto_rejected: 'Bị loại' };

  const cards: (CardData & { createdAt: number; mine: boolean })[] = Object.values(db.surveys)
    .filter((s) => s.status === 'active')
    .map((s) => {
      const c = surveyCounts(db, s.id);
      const st = statusOf(s.id);
      return {
        id: s.id, title: s.title, description: s.description, field: s.field, estMinutes: s.estMinutes, reward: s.reward,
        target: s.target, approved: c.approved, boosted: (s.boostedUntil ?? 0) > Date.now(), deadline: s.deadline,
        owner: db.users[s.ownerId]?.name ?? 'Ẩn danh', matches: user ? matches(s, user) : true,
        done: user?.id === s.ownerId ? '✦ Của bạn' : st ? label[st] : undefined, createdAt: s.createdAt, mine: user?.id === s.ownerId,
      };
    })
    .sort((a, b) => Number(b.boosted) - Number(a.boosted) || Number(!a.done) - Number(!b.done) || Number(b.matches) - Number(a.matches) || b.createdAt - a.createdAt);

  void mine;
  const today = user ? todayCount(db, user.id) : 0;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader
        eyebrow="Điền form – nhận điểm"
        title={<>Khảo sát <span className="text-gradient">đang chờ bạn</span></>}
        sub="Ưu tiên những form khớp với hồ sơ của bạn. Điền thật lòng nhé, phiếu điền bừa sẽ bị loại và nhận cảnh cáo."
      >
        {user && (
          <div className="glass flex items-center gap-4 rounded-3xl px-5 py-3 text-sm">
            <div><p className="text-ink-mute">Hôm nay</p><p className="text-lg font-extrabold" title="Giới hạn chống cày điểm bằng điền bừa hàng loạt. Premium được 40 phiếu/ngày.">{today}/{dailyCapFor(user)} phiếu</p></div>
            <div className="h-10 w-px bg-brand-100" />
            <div><p className="text-ink-mute">Ví điểm</p><p className="text-lg font-extrabold text-amber-600">{user.points}</p></div>
          </div>
        )}
      </PageHeader>
      {!user && <div className="mb-6"><Alert tone="info"><Link href="/dang-ky" className="font-bold underline">Đăng ký</Link> để điền khảo sát, nhận điểm và đăng form của riêng bạn.</Alert></div>}
      {user && isLocked(user) && <div className="mb-6"><Alert tone="bad">Tài khoản đang bị khoá nhận điểm tới {new Date(user.lockedUntil!).toLocaleString('vi-VN')}. Xem lý do trong <Link href="/ho-so" className="underline">Hồ sơ</Link>.</Alert></div>}
      <Feed cards={cards} />
    </div>
  );
}
