import { notFound, redirect } from 'next/navigation';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { surveyCounts, isPremium } from '@/lib/rules';
import ReviewPanel from '@/components/ReviewPanel';

export default async function ManageSurvey({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/dang-nhap?next=/quan-ly/${id}`);
  const db = await readDB();
  const s = db.surveys[id];
  if (!s || (s.ownerId !== user.id && user.role !== 'admin')) notFound();
  const rows = Object.values(db.responses)
    .filter((r) => r.surveyId === s.id && r.status !== 'expired')
    .sort((a, b) => (b.submittedAt ?? b.startedAt) - (a.submittedAt ?? a.startedAt))
    .map((r) => {
      const u = db.users[r.userId];
      return {
        id: r.id, token: r.token, status: r.status, seconds: r.seconds ?? null, submittedAt: r.submittedAt ?? null, startedAt: r.startedAt,
        reason: r.autoReason ?? r.rejectReason ?? null, dispute: r.dispute?.status ?? null,
        formSynced: !!r.formSubmittedAt, name: `Người điền #${r.token}`, hue: u?.avatarHue ?? 0, rep: u?.reputation ?? 0, school: u?.school ?? '', year: u?.year ?? '',
      };
    });
  return (
    <ReviewPanel
      survey={{ id: s.id, title: s.title, status: s.status, target: s.target, reward: s.reward, minSeconds: s.minSeconds, estMinutes: s.estMinutes, completionCode: s.completionCode, trackingEntryId: s.trackingEntryId ?? null, url: s.url, boostedUntil: s.boostedUntil ?? 0, hiddenReason: s.hiddenReason ?? null, createdAt: s.createdAt, hasCheck: !!s.check, synced: !!s.hookLastAt, unmatched: s.hookUnmatched ?? 0 }}
      counts={surveyCounts(db, s.id)}
      rows={rows}
      points={db.users[s.ownerId]?.points ?? 0}
      premium={isPremium(user)}
    />
  );
}
