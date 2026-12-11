'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ActionForm, Submit } from './ActionForm';
import { responseAction } from '@/app/actions';
import { Badge } from './ui';

const LABEL: Record<string, [string, 'good' | 'warn' | 'bad' | 'mute']> = {
  started: ['Đang làm', 'mute'], pending: ['Chờ duyệt', 'warn'], approved: ['Hợp lệ', 'good'], rejected: ['Bị loại', 'bad'], auto_rejected: ['Hệ thống loại', 'bad'], expired: ['Hết hạn', 'mute'],
};

export type Row = { id: string; token: string; status: string; who: string; whoId: string; survey: string; surveyId: string; seconds?: number; reward: number; at: number; reason?: string; dispute?: string; owner?: string; ownerId?: string };

/** Bảng phiếu có ô chọn: admin có thể duyệt hoặc loại hàng loạt các phiếu đang chờ. */
export default function ResponseTable({ rows, hideSurvey }: { rows: Row[]; hideSurvey?: boolean }) {
  const [sel, setSel] = useState<string[]>([]);
  const pending = rows.filter((r) => r.status === 'pending').map((r) => r.id);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <ActionForm action={responseAction}>
      {sel.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      {pending.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink/[.07] bg-brand-50/60 px-4 py-2.5">
          <span className="text-[12px] font-semibold">Đã chọn {sel.length} phiếu chờ duyệt</span>
          <button type="button" className="btn" onClick={() => setSel(sel.length === pending.length ? [] : pending)}>{sel.length === pending.length ? 'Bỏ chọn' : `Chọn tất cả (${pending.length})`}</button>
          <Submit value="approve" className="btn-good">Duyệt</Submit>
          <input name="reason" placeholder="Lý do loại (bắt buộc khi loại)" className="input max-w-[260px]" />
          <Submit value="reject" className="btn-bad" confirm="Loại các phiếu đã chọn? Người điền sẽ nhận cảnh cáo, chủ form được hoàn điểm.">Loại</Submit>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead><tr><th className="w-8"></th><th>Mã</th><th>Người điền</th>{!hideSurvey && <th>Khảo sát</th>}<th>Trạng thái</th><th className="text-right">Thời gian làm</th><th className="text-right">Thưởng</th><th>Lúc</th></tr></thead>
          <tbody>
            {rows.slice(0, 300).map((r) => {
              const [lab, tone] = LABEL[r.status] ?? [r.status, 'mute'];
              return (
                <tr key={r.id}>
                  <td>{r.status === 'pending' && <input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} className="h-4 w-4 accent-[#2B2758]" />}</td>
                  <td><code className="text-[12px]">{r.token}</code></td>
                  <td><Link className="link" href={`/nguoi-dung/${r.whoId}`}>{r.who}</Link></td>
                  {!hideSurvey && <td className="max-w-[260px]"><Link className="hover:underline" href={`/khao-sat/${r.surveyId}`}>{r.survey}</Link>{r.owner && <div className="text-[12px] text-ink-mute">chủ form: {r.owner}</div>}</td>}
                  <td><Badge tone={tone}>{lab}</Badge> {r.dispute && <Badge tone="peach">Khiếu nại: {r.dispute === 'open' ? 'đang mở' : r.dispute === 'overturned' ? 'thắng' : 'bị bác'}</Badge>}{r.reason && <div className="mt-0.5 max-w-[260px] text-[12px] text-rose-600">{r.reason}</div>}</td>
                  <td className="text-right">{r.seconds ? (r.seconds < 120 ? `${r.seconds} giây` : `${Math.round(r.seconds / 60)} phút`) : '—'}</td>
                  <td className="text-right">{r.reward}</td>
                  <td className="whitespace-nowrap text-[12px] text-ink-mute">{new Date(r.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 300 && <p className="px-4 py-2 text-[12px] text-ink-mute">Hiển thị 300 phiếu gần nhất. Dùng bộ lọc để thu hẹp.</p>}
    </ActionForm>
  );
}
