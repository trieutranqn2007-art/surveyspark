import { notFound } from 'next/navigation';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { ownerStats, isLocked, isPremium } from '@/lib/rules';
import { PageHeader } from '@/components/ui';
import AdminPanel from '@/components/AdminPanel';
import ClaimAdmin from '@/components/ClaimAdmin';

export default async function AdminPage() {
  const me = await currentUser();
  if (!me) notFound();
  if (me.role !== 'admin') return <ClaimAdmin />;
  const db = await readDB();
  const users = Object.values(db.users);
  const name = (id: string) => db.users[id]?.name ?? '—';

  const disputes = Object.values(db.responses).filter((r) => r.dispute?.status === 'open').map((r) => ({
    id: r.id, token: r.token, survey: db.surveys[r.surveyId]?.title ?? '', surveyId: r.surveyId, respondent: name(r.userId), owner: name(r.ownerId),
    reason: r.rejectReason ?? '', text: r.dispute!.text, seconds: r.seconds ?? 0, at: r.dispute!.at, ownerRate: Math.round(ownerStats(db, r.ownerId).approveRate * 100),
  }));
  const purchases = Object.values(db.purchases).filter((p) => p.status === 'pending').map((p) => ({ ...p, user: name(p.userId), email: db.users[p.userId]?.email ?? '' }));
  const surveys = Object.values(db.surveys).filter((s) => s.status === 'hidden' || s.reports.length > 0).map((s) => ({
    id: s.id, title: s.title, owner: name(s.ownerId), status: s.status, url: s.url, reports: s.reports.map((r) => ({ who: name(r.userId), reason: r.reason, at: r.at })),
  }));
  const deviceGroups = new Map<string, string[]>();
  for (const u of users) for (const d of u.deviceIds) if (d !== 'unknown') deviceGroups.set(d, [...(deviceGroups.get(d) ?? []), u.id]);
  const shared = new Set<string>();
  for (const ids of deviceGroups.values()) if (ids.length > 1) ids.forEach((i) => shared.add(i));

  const rows = users.sort((a, b) => b.createdAt - a.createdAt).map((u) => {
    const os = ownerStats(db, u.id);
    const flags: string[] = [];
    if (shared.has(u.id)) flags.push('Chung thiết bị');
    if (os.flagged) flags.push(`Loại ${Math.round((1 - os.approveRate) * 100)}% phiếu`);
    if (u.reputation < 50) flags.push('Uy tín thấp');
    if (isLocked(u)) flags.push('Đang khoá');
    if (u.banned) flags.push('Đình chỉ');
    return {
      id: u.id, name: u.name, email: u.email, school: u.school, hue: u.avatarHue, points: u.points, rep: u.reputation, role: u.role,
      approved: u.approvedCount, rejected: u.rejectedCount, banned: !!u.banned, locked: isLocked(u), premium: isPremium(u), createdAt: u.createdAt, flags,
      twins: shared.has(u.id) ? users.filter((x) => x.id !== u.id && x.deviceIds.some((d) => u.deviceIds.includes(d) && d !== 'unknown')).map((x) => x.email) : [],
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader eyebrow="Chỉ admin" title={<>Bảng <span className="text-gradient">quản trị</span></>} sub="Xử lý khiếu nại, báo cáo, thanh toán và tài khoản đáng ngờ." />
      <AdminPanel disputes={disputes} purchases={purchases} surveys={surveys} users={rows} meId={me.id} />
    </div>
  );
}
