import Link from 'next/link';
import { Zap, ArrowRight } from 'lucide-react';

/** Gợi ý mua gói khi ví không đủ trả phiếu tiếp theo. */
export default function BuyNudge({ points, need, paused }: { points: number; need: number; paused: number }) {
  const lack = Math.max(0, need - points);
  return (
    <div className="mt-6 flex flex-col gap-4 rounded-3xl border-2 border-ink bg-peach p-5 shadow-sticker sm:flex-row sm:items-center">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-white"><Zap className="h-6 w-6" fill="currentColor" /></span>
      <div className="flex-1 text-sm">
        <p className="text-base font-extrabold">Ví còn {points} điểm, thiếu {lack} điểm cho phiếu tiếp theo</p>
        <p className="mt-1 text-ink-soft">
          {paused > 0 ? `${paused} khảo sát đang tạm dừng vì hết điểm. ` : 'Khảo sát sẽ tự tạm dừng khi ví không đủ. '}
          Gói 100 điểm chỉ 29.000đ, khảo sát chạy tiếp ngay sau khi admin xác nhận chuyển khoản.
        </p>
      </div>
      <Link href="/nang-cap" className="btn-primary shrink-0">Mua điểm <ArrowRight className="h-4 w-4" /></Link>
    </div>
  );
}
