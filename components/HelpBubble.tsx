'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { MessageCircle, X, Sparkles } from 'lucide-react';
import Link from 'next/link';

const FAQ = [
  { q: 'Làm sao để có điểm?', a: 'Vào mục Khảo sát, chọn form phù hợp, bấm “Bắt đầu”, điền form thật lòng, rồi nhập mã hoàn thành ở cuối form. Điểm vào ví sau khi chủ form duyệt (tối đa 72h, quá hạn tự cộng).' },
  { q: 'Đăng khảo sát mất bao nhiêu điểm?', a: 'Mỗi phiếu hợp lệ trả số điểm bằng số phút ước tính (tối thiểu 2). Điểm chỉ bị trừ khi có người bắt đầu điền; phiếu bị loại hay phiên hết hạn đều được hoàn lại.' },
  { q: 'Vì sao phiếu của tôi bị loại?', a: 'Có 3 lớp kiểm tra tự động: điền nhanh bất thường, sai mã hoàn thành 3 lần, sai câu hỏi kiểm tra sự chú ý. Ngoài ra chủ form có thể loại phiếu điền bừa và phải ghi rõ lý do. Bạn được khiếu nại trong 7 ngày.' },
  { q: 'Cảnh cáo và khoá tài khoản?', a: 'Mỗi phiếu bị loại = 1 cảnh cáo. 3 cảnh cáo trong 30 ngày sẽ bị khoá nhận điểm 3 ngày. Uy tín dưới 30 bị khoá 7 ngày. Bị khoá 3 lần thì đình chỉ tài khoản.' },
  { q: 'Bấm nhầm “Bắt đầu”, thoát sao?', a: 'Bấm “Thoát / Huỷ” trong khung đang làm. Không bị phạt nếu bạn chưa nộp form, và được làm lại 1 lần. Quá thời gian tối đa thì phiên tự huỷ (uy tín −1).' },
  { q: 'Bị loại rồi có chuộc lỗi được không?', a: 'Có! 5 phiếu hợp lệ liên tiếp tự gỡ 1 cảnh cáo, mỗi phiếu hợp lệ còn +1 uy tín. Bị chủ form loại oan thì khiếu nại ngay trên trang khảo sát đó.' },
  { q: 'Dư nhiều điểm thì làm gì?', a: '150 điểm đổi được 7 ngày Premium (trang Nâng cấp), hoặc dùng đẩy khảo sát của bạn lên đầu danh sách.' },
  { q: 'Sao giới hạn 20 phiếu/ngày?', a: 'Để không ai cày điểm bằng cách điền bừa hàng loạt. Premium được 40 phiếu/ngày.' },
  { q: 'Chủ form loại phiếu bừa để lấy data free?', a: 'Không được đâu: tỉ lệ duyệt của chủ form được công khai trên từng khảo sát, khiếu nại thành công thì chủ form bị trừ uy tín và thu lại điểm, tỉ lệ loại trên 40% sẽ bị gắn cờ cho admin.' },
];

export default function HelpBubble() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState<number | null>(null);
  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9, originX: 1, originY: 1 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="absolute bottom-20 right-0 w-[min(92vw,360px)] overflow-hidden rounded-3xl border-2 border-ink bg-white shadow-sticker-lav"
          >
            <div className="border-b-2 border-ink bg-brand-500 p-5 text-white">
              <p className="flex items-center gap-2 font-bold"><Sparkles className="h-5 w-5" /> Spark hỗ trợ</p>
              <p className="text-sm text-white/85">Câu hỏi thường gặp về SurveySpark</p>
            </div>
            <div className="max-h-[50vh] space-y-2 overflow-y-auto p-4">
              {FAQ.map((f, k) => (
                <div key={k} className="rounded-2xl border-2 border-ink/15 bg-cream">
                  <button className="w-full px-4 py-3 text-left text-sm font-semibold" onClick={() => setI(i === k ? null : k)}>{f.q}</button>
                  <AnimatePresence>
                    {i === k && (
                      <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4 text-sm text-ink-soft">
                        <span className="block pb-3">{f.a}</span>
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              ))}
              <Link href="/quy-dinh" className="block pt-1 text-center text-sm font-semibold text-brand-600 hover:underline" onClick={() => setOpen(false)}>Xem đầy đủ Quy định cộng đồng →</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((o) => !o)}
        data-spark className="relative grid h-16 w-16 place-items-center rounded-full border-2 border-ink bg-brand-500 text-white shadow-sticker"
        aria-label="Hỗ trợ"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/30" />
        {open ? <X className="h-7 w-7" /> : <MessageCircle className="h-7 w-7" fill="currentColor" />}
      </motion.button>
    </div>
  );
}
