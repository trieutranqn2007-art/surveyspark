import Link from 'next/link';
import { PageHeader, Reveal } from '@/components/ui';
import ShareSite from '@/components/ShareSite';
import { baseUrl } from '@/lib/mail';
import { RULES } from '@/lib/rules';
import { GraduationCap, Users, ShieldCheck, Phone, MessageCircle, Filter, Lock, Coins } from 'lucide-react';

export const metadata = { title: 'Giới thiệu · SurveySpark' };

const faqs = [
  ['SurveySpark có miễn phí không?', 'Có. Điền khảo sát để kiếm điểm, dùng điểm để tìm người trả lời. Gói trả phí chỉ dành cho lúc cần nhanh hơn hoặc lọc đối tượng sâu hơn (trường, ngành).'],
  ['Làm sao để khảo sát của tôi đến đúng đối tượng?', 'Khi đăng, chọn đối tượng theo giới tính, năm học, khu vực, uy tín (Premium thêm trường và ngành) và thêm câu hỏi sàng lọc. Người không phù hợp sẽ không thấy nút điền và không tốn điểm của bạn.'],
  ['Làm sao biết người ta không điền bừa?', 'Hệ thống tính giờ, chặn nộp quá nhanh, kiểm tra mã hoàn thành, câu hỏi kiểm tra sự chú ý, đồng bộ trực tiếp với Google Form và máy quét phát hiện chọn lụi trong file kết quả.'],
  ['Chủ khảo sát có biết tôi là ai không?', 'Không. Chủ khảo sát chỉ thấy bí danh “Người điền #mã”, trường, năm học và điểm uy tín của bạn.'],
  ['Dữ liệu của tôi có bị bán không?', 'Không bao giờ. Bạn có thể tải về hoặc xoá toàn bộ dữ liệu trong trang Hồ sơ bất cứ lúc nào.'],
  ['Mẫu từ SurveySpark có đại diện không?', 'Đây là mẫu thuận tiện, phù hợp nhất với đề tài về sinh viên và Gen Z. Hãy ghi rõ phương pháp chọn mẫu và dùng báo cáo phiếu hợp lệ/bị loại khi viết phần làm sạch dữ liệu.'],
];

export default async function AboutPage() {
  const url = await baseUrl();
  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <PageHeader eyebrow="Về chúng tôi" title={<>Sinh ra từ một <span className="text-brand-500">deadline NCKH</span></>} sub="Nhóm sinh viên chúng mình từng mất cả tuần đi xin người điền form, nhận về toàn phiếu chọn lụi. SurveySpark biến việc giúp nhau điền khảo sát thành một vòng trao đổi công bằng, có kiểm soát chất lượng." />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { icon: GraduationCap, t: 'Dành cho ai', d: 'Sinh viên đại học, cao học đang làm NCKH, khoá luận, bài tập nhóm cần dữ liệu khảo sát; và mọi sinh viên muốn giúp bạn bè.', c: 'bg-white' },
          { icon: Coins, t: 'Cho đi, nhận lại', d: `Điền 1 phiếu ~5 phút = +5 điểm (tối đa ${RULES.dailyEarnCap} điểm/ngày). Đăng khảo sát và trả điểm cho người điền, cộng ${Math.round(RULES.platformFee * 100)}% phí sàn. Mời bạn bè: +${RULES.referralReward} điểm.`, c: 'bg-peach' },
          { icon: ShieldCheck, t: 'Dữ liệu sạch', d: '7 lớp chống gian lận, chủ form duyệt từng phiếu, người điền có quyền khiếu nại.', c: 'bg-brand-100' },
        ].map((x, i) => (
          <Reveal key={x.t} delay={i * 0.06}>
            <div className={`h-full rounded-3xl border-2 border-ink p-5 shadow-sticker ${x.c}`}>
              <x.icon className="h-7 w-7" />
              <h2 className="mt-3 text-lg font-extrabold">{x.t}</h2>
              <p className="mt-1 text-sm text-ink-soft">{x.d}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="card mt-8">
          <h2 className="text-xl font-extrabold">Đúng người, đúng khảo sát</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Users, t: 'Hồ sơ khi đăng ký', d: 'Trường, ngành, năm học, giới tính, năm sinh, khu vực.' },
              { icon: Filter, t: 'Tự động lọc', d: 'Khảo sát chỉ mở cho người khớp đối tượng; trang Khảo sát mặc định chỉ hiện khảo sát phù hợp với bạn.' },
              { icon: Lock, t: 'Câu hỏi sàng lọc', d: 'Chủ form hỏi thêm 1 câu trước khi cho điền; trả lời không phù hợp sẽ bị từ chối, chỉ được trả lời 1 lần.' },
            ].map((x) => (
              <div key={x.t} className="rounded-2xl bg-cream p-4 ring-1 ring-ink/10">
                <x.icon className="h-5 w-5 text-brand-600" />
                <p className="mt-2 font-bold">{x.t}</p>
                <p className="mt-1 text-sm text-ink-soft">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <h2 className="mb-4 mt-10 text-2xl font-extrabold">Câu hỏi thường gặp</h2>
      <div className="space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="card group cursor-pointer">
            <summary className="flex items-center justify-between gap-4 font-bold marker:hidden">{q}<span className="text-xl transition group-open:rotate-45">+</span></summary>
            <p className="mt-3 text-ink-soft">{a}</p>
          </details>
        ))}
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border-2 border-ink bg-ink p-6 text-white shadow-sticker-peach">
          <h2 className="text-xl font-extrabold">Liên hệ</h2>
          <p className="mt-3 flex items-center gap-2"><Phone className="h-4 w-4 text-peach" /> 0816 133 458 (điện thoại / Zalo)</p>
          <p className="mt-2 flex items-center gap-2"><MessageCircle className="h-4 w-4 text-peach" /> Bong bóng hỗ trợ ở góc phải màn hình</p>
          <p className="mt-4 text-sm text-white/70">Xem thêm: <Link href="/chinh-sach-bao-mat" className="underline">Chính sách bảo mật</Link> · <Link href="/dieu-khoan" className="underline">Điều khoản</Link> · <Link href="/quy-dinh" className="underline">Quy định</Link></p>
        </div>
        <div className="rounded-3xl border-2 border-ink bg-white p-6 shadow-sticker">
          <h2 className="text-xl font-extrabold">Lan toả SurveySpark</h2>
          <p className="mt-2 text-sm text-ink-soft">Càng nhiều bạn tham gia, khảo sát của ai cũng đầy phiếu nhanh hơn. Gửi link vào nhóm lớp, nhóm NCKH của bạn nhé.</p>
          <div className="mt-4"><ShareSite url={url} /></div>
        </div>
      </div>
    </div>
  );
}
