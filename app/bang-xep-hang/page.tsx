import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { tier } from '@/lib/rules';
import { PageHeader } from '@/components/ui';
import Leaderboard from '@/components/Leaderboard';

export default async function LeaderboardPage() {
  const [db, me] = await Promise.all([readDB(), currentUser()]);
  const weekAgo = Date.now() - 7 * 86400000;
  const users = Object.values(db.users).filter((u) => !u.banned);
  const weekly = new Map<string, number>();
  for (const r of Object.values(db.responses)) if (r.status === 'approved' && (r.reviewedAt ?? 0) > weekAgo) weekly.set(r.userId, (weekly.get(r.userId) ?? 0) + 1);
  const map = (u: (typeof users)[number], score: number) => ({ id: u.id, name: u.name, school: u.school, hue: u.avatarHue, score, rep: u.reputation, tier: tier(u.reputation), me: u.id === me?.id });
  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <PageHeader eyebrow="Vinh danh người giúp đỡ" title={<>Bảng <span className="text-gradient">xếp hạng</span></>} sub="Xếp theo số phiếu hợp lệ: chỉ phiếu được duyệt mới được tính, nên không thể leo top bằng cách điền bừa." />
      <Leaderboard
        boards={{
          week: users.map((u) => map(u, weekly.get(u.id) ?? 0)).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 50),
          all: users.map((u) => map(u, u.approvedCount)).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 50),
          rep: users.map((u) => map(u, u.reputation)).filter((x) => x.score > 0 && db.users[x.id].approvedCount >= 3).sort((a, b) => b.score - a.score).slice(0, 50),
        }}
      />
    </div>
  );
}
