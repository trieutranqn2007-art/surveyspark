import { RULES } from '@/lib/rules';
import { PageHeader, Reveal } from '@/components/ui';

const sections = [
  {
    t: '1. Một người, một tài khoản',
    items: [
      `Mỗi người chỉ được dùng một tài khoản. Mỗi thiết bị tối đa ${RULES.accountsPerDevice} tài khoản, mỗi mạng tối đa ${RULES.signupPerIpPerDay} tài khoản mỗi ngày.`,
      'Tài khoản tạo trên cùng thiết bị với tài khoản khác không nhận điểm chào mừng và bị gắn cờ cho admin.',
      'Các tài khoản dùng chung thiết bị không được điền khảo sát của nhau.',
      'Điểm chào mừng chỉ được cộng sau khi xác nhận email qua liên kết gửi về hộp thư.',
      'Hồ sơ (giới tính, năm sinh) không sửa được sau khi đăng ký để tránh khai gian để lọt bộ lọc đối tượng.',
    ],
  },
  {
    t: '2. Điền khảo sát',
    items: [
      `Tối đa ${RULES.dailyCap} phiếu mỗi ngày. Mỗi khảo sát chỉ điền một lần.`,
      'Hệ thống bấm giờ từ lúc bấm Bắt đầu. Nộp nhanh hơn thời gian tối thiểu (khoảng 35% thời gian ước tính) sẽ bị loại tự động.',
      `Nhập sai mã hoàn thành ${RULES.maxCodeAttempts} lần sẽ bị loại. Sai câu hỏi kiểm tra sự chú ý sẽ bị loại.`,
      'Phiên làm bài tự hết hạn sau 3 giờ. Đã huỷ hoặc nhập sai mã thì không làm lại được khảo sát đó.',
      'Điểm được giữ ở trạng thái chờ cho đến khi chủ form duyệt. Sau 72 giờ không được xét sẽ tự động cộng.',
    ],
  },
  {
    t: '3. Cảnh cáo, khoá và đình chỉ',
    items: [
      'Mỗi phiếu bị loại (tự động hoặc bởi chủ form) = 1 cảnh cáo.',
      `Uy tín bắt đầu ở ${RULES.rep.start}: +1 mỗi phiếu hợp lệ, −5 khi bị hệ thống loại, −10 khi bị chủ form loại.`,
      `${RULES.strikesToLock} cảnh cáo trong 30 ngày: khoá nhận điểm ${RULES.lockMs / 86400000} ngày.`,
      `Uy tín dưới ${RULES.rep.lockBelow}: khoá nhận điểm ${RULES.lockMsLowRep / 86400000} ngày.`,
      `Bị khoá ${RULES.locksToBan} lần: đình chỉ tài khoản.`,
    ],
  },
  {
    t: '4. Trách nhiệm của chủ khảo sát',
    items: [
      'Chỉ đăng link Google Forms hoặc Microsoft Forms. Không thu thập CCCD, mật khẩu, số tài khoản ngân hàng hay thông tin nhạy cảm khác.',
      'Mỗi phiếu trả điểm bằng số phút ước tính (tối thiểu 2). Điểm được ký quỹ khi có người bắt đầu và hoàn lại nếu phiếu bị loại hoặc hết hạn.',
      'Loại phiếu phải chọn lý do cụ thể, người điền thấy lý do đó.',
      'Tỉ lệ duyệt của chủ form được công khai. Loại trên 40% phiếu (từ 10 phiếu trở lên) sẽ bị gắn cờ.',
      `Khảo sát bị ${RULES.reportsToHide} người báo cáo sẽ tạm ẩn chờ admin xem xét.`,
    ],
  },
  {
    t: '5. Khiếu nại',
    items: [
      'Người điền được khiếu nại phiếu bị chủ form loại trong vòng 7 ngày.',
      'Nếu admin đảo quyết định: người điền được cộng điểm và gỡ cảnh cáo; chủ form bị thu lại điểm đã hoàn và trừ 10 uy tín.',
      'Phiếu bị hệ thống loại tự động (quá nhanh, sai mã, sai câu kiểm tra) không khiếu nại được vì dựa trên dữ liệu khách quan.',
    ],
  },
  {
    t: '6. Giới hạn về mẫu nghiên cứu',
    items: [
      'Người trả lời trên SurveySpark chủ yếu là sinh viên, nên phù hợp nhất với đề tài về sinh viên hoặc Gen Z.',
      'Hãy ghi rõ phương pháp chọn mẫu (mẫu thuận tiện qua nền tảng trao đổi khảo sát) và dùng báo cáo phiếu hợp lệ / bị loại khi viết phần làm sạch dữ liệu.',
    ],
  },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader eyebrow="Minh bạch & công bằng" title={<>Quy định <span className="text-gradient">cộng đồng</span></>} sub="Luật chơi giống nhau cho cả người điền và người đăng. Mọi con số dưới đây chính là cấu hình đang chạy trên hệ thống." />
      <div className="space-y-4">
        {sections.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.05}>
            <div className="card">
              <h2 className="text-lg font-bold">{s.t}</h2>
              <ul className="mt-3 space-y-2 text-ink-soft">
                {s.items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-brand-500 to-pink-500" />{x}</li>)}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
