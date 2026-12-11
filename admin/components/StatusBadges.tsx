import { Badge } from './ui';
import { PURCHASE_LABEL, RESPONSE_LABEL, SURVEY_LABEL } from '@/lib/stats';

export function RespBadge({ s }: { s: string }) {
  const tone = s === 'approved' ? 'good' : s === 'pending' ? 'warn' : s === 'rejected' || s === 'auto_rejected' ? 'bad' : 'mute';
  return <Badge tone={tone}>{RESPONSE_LABEL[s] ?? s}</Badge>;
}
export function PayBadge({ s }: { s: string }) {
  const tone = s === 'approved' ? 'good' : s === 'claimed' ? 'peach' : s === 'rejected' ? 'bad' : 'mute';
  return <Badge tone={tone}>{PURCHASE_LABEL[s] ?? s}</Badge>;
}
export function SurveyBadge({ s }: { s: string }) {
  const tone = s === 'active' ? 'good' : s === 'hidden' ? 'bad' : s === 'paused' ? 'warn' : 'mute';
  return <Badge tone={tone}>{SURVEY_LABEL[s] ?? s}</Badge>;
}
