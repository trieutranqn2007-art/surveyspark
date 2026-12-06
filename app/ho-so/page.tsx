import { redirect } from 'next/navigation';
import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { tier, isLocked, isPremium, RULES, YEARS, REGIONS, refCodeOf } from '@/lib/rules';
import ProfileClient from '@/components/ProfileClient';
import { mailEnabled } from '@/lib/mail';

export default async function ProfilePage() {
  const user = await currentUser();
  if (!user) redirect('/dang-nhap?next=/ho-so');
  const db = await readDB();
  const responses = Object.values(db.responses)
    .filter((r) => r.userId === user.id && r.status !== 'expired' && r.status !== 'started')
    .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0))
    .map((r) => ({
      id: r.id, title: db.surveys[r.surveyId]?.title ?? '—', surveyId: r.surveyId, token: r.token, status: r.status, reward: r.reward,
      submittedAt: r.submittedAt ?? r.startedAt, reviewedAt: r.reviewedAt ?? null, reason: r.autoReason ?? r.rejectReason ?? null,
      dispute: r.dispute ? { status: r.dispute.status, note: r.dispute.adminNote ?? null } : null,
      canDispute: r.status === 'rejected' && !r.dispute && Date.now() - (r.reviewedAt ?? 0) < RULES.disputeWindowMs,
    }));
  const txs = db.txs.filter((t) => t.userId === user.id).slice(-40).reverse();
  const recentStrikes = user.strikes.filter((s) => !s.revoked && Date.now() - s.at < RULES.strikeWindowMs).length;
  return (
    <ProfileClient
      user={{
        name: user.name, email: user.email, school: user.school, major: user.major, year: user.year, region: user.region,
        yearLabel: YEARS.find((y) => y.v === user.year)?.l ?? '', regionLabel: REGIONS.find((r) => r.v === user.region)?.l ?? '',
        hue: user.avatarHue, points: user.points, reputation: user.reputation, tier: tier(user.reputation), approved: user.approvedCount,
        rejected: user.rejectedCount, locked: isLocked(user) ? user.lockedUntil! : null, premiumUntil: isPremium(user) ? user.premiumUntil! : null,
        strikes: user.strikes.slice().reverse(), recentStrikes, createdAt: user.createdAt, eduEmail: /\.edu(\.vn)?$/i.test(user.email.split('@')[1] ?? ''),
        verified: !!user.emailVerified, welcomePending: !!user.welcomePending, mailOn: mailEnabled(),
        refCode: refCodeOf(user), consentAt: user.consentAt,
        invited: Object.values(db.users).filter((x) => x.referredBy === user.id).length,
        invitedRewarded: Object.values(db.users).filter((x) => x.referredBy === user.id && x.referralRewarded).length,
        redeemProgress: user.redeemProgress ?? 0,
      }}
      responses={responses}
      txs={txs}
      strikesToLock={RULES.strikesToLock}
      rules={{ redeemAfter: RULES.redeemAfter, referralReward: RULES.referralReward, referralNeed: RULES.referralNeedApproved }}
    />
  );
}
