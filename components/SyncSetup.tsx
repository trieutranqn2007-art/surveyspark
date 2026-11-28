'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Link2, Copy, Check, Loader2, RefreshCw, CircleCheck, CircleDashed } from 'lucide-react';
import { syncKey } from '@/app/actions';
import { Alert } from './ui';

function script(base: string, key: string) {
  return `// SurveySpark – đồng bộ phiếu tự động (dán vào Apps Script của Google Form)
var HOOK = '${base}/api/form-hook';
var KEY = '${key}';

// Chạy mỗi khi có người bấm "Gửi" trên form
function onFormSubmit(e) {
  var token = '';
  e.response.getItemResponses().forEach(function (r) {
    if (/surveyspark/i.test(r.getItem().getTitle())) token = String(r.getResponse()).trim();
  });
  UrlFetchApp.fetch(HOOK, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ key: KEY, token: token, submittedAt: e.response.getTimestamp().getTime() })
  });
}

// Chạy 1 lần để kiểm tra kết nối
function thuKetNoi() {
  var r = UrlFetchApp.fetch(HOOK, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ key: KEY, token: 'TEST' })
  });
  Logger.log(r.getContentText());
}`;
}

export default function SyncSetup({ surveyId, connected, unmatched, hasTracking }: { surveyId: string; connected: boolean; unmatched: number; hasTracking: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const base = typeof window !== 'undefined' ? window.location.origin : '';

  const load = (reset = false) => start(async () => {
    const r = await syncKey(surveyId, reset);
    if (r.ok) { setKey(r.key); setOpen(true); if (reset) router.refresh(); } else setErr(r.error);
  });

  return (
    <div className="card mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white"><Link2 className="h-6 w-6" /></span>
        <div className="flex-1">
          <p className="flex items-center gap-2 font-bold">
            Đồng bộ tự động với Google Form
            {connected ? <span className="chip bg-emerald-50 text-emerald-700"><CircleCheck className="h-3.5 w-3.5" /> Đã kết nối</span> : <span className="chip bg-ink/5 text-ink-mute"><CircleDashed className="h-3.5 w-3.5" /> Chưa bật</span>}
          </p>
          <p className="text-sm text-ink-soft">
            {connected
              ? <>Hệ thống nhận tín hiệu ngay khi ai đó bấm Gửi trên Google Form. Người điền <b>chỉ được xác nhận khi form thật sự đã nộp</b>, và thời gian làm bài tính đúng tới lúc nộp.{unmatched > 0 && <> Có {unmatched} lượt nộp không mang mã SurveySpark (người ngoài điền trực tiếp form).</>}</>
              : 'Không bắt buộc. Bật lên thì không ai “khai đã điền” được nữa: web biết chính xác ai đã bấm Gửi và lúc nào. Mất khoảng 3 phút cài đặt.'}
          </p>
        </div>
        <button disabled={busy} onClick={() => (open ? setOpen(false) : load())} className="btn-soft shrink-0">{busy && <Loader2 className="h-4 w-4 animate-spin" />} {open ? 'Thu gọn' : connected ? 'Xem cài đặt' : 'Hướng dẫn cài'}</button>
      </div>
      {err && <div className="mt-3"><Alert>{err}</Alert></div>}
      <AnimatePresence>
        {open && key && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-5 space-y-4 border-t border-brand-100 pt-5 text-sm">
              {!hasTracking && <Alert tone="warn">Cần bật <b>mã theo dõi</b> trước: form phải có câu trả lời ngắn tên “Mã SurveySpark” và khảo sát dùng link điền sẵn (mục “Khuyến nghị” lúc đăng). Không có mã thì hệ thống không biết phiếu nào của ai.</Alert>}
              <ol className="list-decimal space-y-2 pl-5 text-ink-soft">
                <li>Mở Google Form ở chế độ chỉnh sửa → bấm <b>⋮ (góc phải)</b> → <b>Apps Script</b> (hoặc Tiện ích mở rộng → Apps Script).</li>
                <li>Xoá hết nội dung có sẵn, <b>dán đoạn mã bên dưới</b>, bấm 💾 Lưu.</li>
                <li>Chọn hàm <b>thuKetNoi</b> ở thanh trên → bấm <b>▶ Chạy</b> → cấp quyền (Advanced → Go to… → Allow). Trạng thái ở đây sẽ chuyển “Đã kết nối” sau khi tải lại trang.</li>
                <li>Bấm biểu tượng ⏰ <b>Trình kích hoạt</b> (Triggers) → <b>Thêm trình kích hoạt</b> → hàm <b>onFormSubmit</b>, nguồn sự kiện <b>Từ biểu mẫu</b>, loại <b>Khi gửi biểu mẫu</b> → Lưu.</li>
              </ol>
              <div className="relative">
                <pre className="max-h-72 overflow-auto rounded-2xl bg-ink p-4 text-xs leading-relaxed text-emerald-200"><code>{script(base, key)}</code></pre>
                <button onClick={() => { navigator.clipboard.writeText(script(base, key)); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="btn absolute right-3 top-3 bg-white/15 px-3 py-1.5 text-white hover:bg-white/25">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Đã chép' : 'Chép mã'}
                </button>
              </div>
              <p className="text-xs text-ink-mute">Đoạn mã chứa khoá bí mật riêng của khảo sát này, đừng chia sẻ. Khi đã kết nối, mọi phiếu mới đều phải có tín hiệu từ Google Form mới xác nhận được.</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => router.refresh()} className="btn-soft"><RefreshCw className="h-4 w-4" /> Kiểm tra trạng thái</button>
                {connected && <button disabled={busy} onClick={() => load(true)} className="btn-danger">Tắt đồng bộ (để cài lại)</button>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
